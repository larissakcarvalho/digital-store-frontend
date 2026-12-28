/**
 * Área administrativa do catálogo (/admin).
 *
 * Lista os produtos como a API guarda (preço cheio, desconto, estoque,
 * habilitado, categorias) e permite criar, editar e excluir produtos e
 * categorias. A tela não decide quem pode salvar: toda escrita vai com o
 * token da sessão e a API confere ADMIN_EMAILS no servidor, respondendo
 * 403 para conta comum. Esse 403 aparece aqui como aviso claro, sem
 * fingir que salvou.
 *
 * Excluir pede confirmação digitada pelo navegador (confirm) porque não
 * há lixeira: apagou, saiu da loja.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  fetchAdminCatalog,
  updateCategory,
  updateProduct,
} from '../services/authApi'
import { formatPriceInput, parsePriceInput, slugify } from '../services/session'
import { formatPrice } from '../data/products'
import { API_BASE_URL } from '../services/productApi'

const emptyForm = {
  id: null,
  name: '',
  slug: '',
  price: '',
  priceWithDiscount: '',
  stock: '0',
  enabled: true,
  description: '',
  categoryIds: [],
  imageUrl: '',
  originalImageUrl: '',
  originalImageIds: [],
  options: [],
  originalOptionIds: [],
}

function formFromProduct(product) {
  return {
    id: product.id,
    name: product.name || '',
    slug: product.slug || '',
    price: formatPriceInput(product.price),
    priceWithDiscount: product.price_with_discount > 0
      ? formatPriceInput(product.price_with_discount)
      : '',
    stock: String(product.stock ?? 0),
    enabled: Boolean(product.enabled),
    description: product.description || '',
    categoryIds: product.category_ids || [],
    imageUrl: product.images?.[0]?.content || '',
    originalImageUrl: product.images?.[0]?.content || '',
    originalImageIds: (product.images || []).map((image) => image.id),
    // Opções editáveis: título, tipo e valores separados por vírgula.
    options: (product.options || []).map((option) => ({
      id: option.id,
      title: option.title || '',
      type: option.type || 'text',
      shape: option.shape || 'square',
      radius: option.radius || 0,
      valuesText: (option.values || []).join(', '),
    })),
    originalOptionIds: (product.options || []).map((option) => option.id),
  }
}

export default function AdminPage({ session, navigate, onCatalogChanged, onSessionExpired }) {
  const [catalog, setCatalog] = useState({ products: [], categories: [] })
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [categoryName, setCategoryName] = useState('')
  const [editingCategory, setEditingCategory] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setCatalog(await fetchAdminCatalog(session.token))
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [session.token])

  useEffect(() => {
    load()
  }, [load])

  // Centraliza o tratamento das escritas: sucesso recarrega a lista e a
  // vitrine; 401 derruba a sessão (token vencido); 403 explica que a conta
  // não é administradora, sem apagar o que foi digitado no formulário.
  const runWrite = async (action, successMessage) => {
    setError('')
    setFeedback('')
    setSaving(true)
    try {
      await action()
      setFeedback(successMessage)
      await load()
      onCatalogChanged()
      return true
    } catch (requestError) {
      if (requestError.status === 401) {
        onSessionExpired()
        navigate(null, '/login?voltar=/admin')
        return false
      }
      setError(
        requestError.status === 403
          ? 'Sua conta entrou, mas não é administradora da loja. Só o e-mail configurado no servidor (ADMIN_EMAILS) pode alterar o catálogo.'
          : requestError.message,
      )
      return false
    } finally {
      setSaving(false)
    }
  }

  const updateField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((current) => {
      const next = { ...current, [field]: value }
      // Slug acompanha o nome enquanto a pessoa não mexer nele à mão.
      if (field === 'name' && (!current.slug || current.slug === slugify(current.name))) {
        next.slug = slugify(value)
      }
      return next
    })
  }

  const toggleCategory = (categoryId) => {
    setForm((current) => ({
      ...current,
      categoryIds: current.categoryIds.includes(categoryId)
        ? current.categoryIds.filter((id) => id !== categoryId)
        : [...current.categoryIds, categoryId],
    }))
  }

  const updateOption = (index, field, value) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, position) => (
        position === index ? { ...option, [field]: value } : option
      )),
    }))
  }
  const addOption = () => {
    setForm((current) => ({
      ...current,
      options: [...current.options, { title: '', type: 'text', shape: 'square', radius: 0, valuesText: '' }],
    }))
  }
  const removeOption = (index) => {
    setForm((current) => ({
      ...current,
      options: current.options.filter((_, position) => position !== index),
    }))
  }

  const submitCategoryEdit = async (event) => {
    event.preventDefault()
    if (!editingCategory) return
    const name = editingCategory.name.trim()
    if (!name) return
    const saved = await runWrite(
      () => updateCategory(session.token, editingCategory.id, {
        name,
        slug: slugify(name),
        use_in_menu: editingCategory.use_in_menu,
      }),
      'Categoria atualizada.',
    )
    if (saved) setEditingCategory(null)
  }

  const submitProduct = async (event) => {
    event.preventDefault()
    const price = parsePriceInput(form.price)
    const priceWithDiscount = form.priceWithDiscount.trim()
      ? parsePriceInput(form.priceWithDiscount)
      : 0
    if (price === null || priceWithDiscount === null) {
      setError('Confira os preços: use valores como 199,90.')
      return
    }
    if (priceWithDiscount > 0 && priceWithDiscount >= price) {
      setError('O preço com desconto precisa ser menor que o preço cheio.')
      return
    }
    const stock = Number(form.stock)
    if (!Number.isInteger(stock) || stock < 0) {
      setError('O estoque precisa ser um número inteiro a partir de zero.')
      return
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      price,
      price_with_discount: priceWithDiscount,
      stock,
      enabled: form.enabled,
      description: form.description.trim(),
      category_ids: form.categoryIds,
    }
    // Trocar a imagem SUBSTITUI a atual (antes só adicionava outra e a
    // antiga ficava na galeria); limpar o campo remove as imagens.
    const nextImageUrl = form.imageUrl.trim()
    if (nextImageUrl !== form.originalImageUrl) {
      if (nextImageUrl) {
        payload.images = [
          ...(form.originalImageIds.length
            ? [{ id: form.originalImageIds[0], content: nextImageUrl }]
            : [{ content: nextImageUrl }]),
          ...form.originalImageIds.slice(1).map((id) => ({ id, deleted: true })),
        ]
      } else {
        payload.images = form.originalImageIds.map((id) => ({ id, deleted: true }))
      }
    }
    // Opções: as da tela valem; opção original que saiu da tela é excluída.
    const optionPayload = form.options
      .filter((option) => option.title.trim())
      .map((option) => ({
        ...(option.id ? { id: option.id } : {}),
        title: option.title.trim(),
        type: option.type,
        shape: option.shape || 'square',
        radius: option.radius || 0,
        values: option.valuesText.split(',').map((value) => value.trim()).filter(Boolean),
      }))
    const keptOptionIds = new Set(optionPayload.map((option) => option.id).filter(Boolean))
    payload.options = [
      ...optionPayload,
      ...form.originalOptionIds
        .filter((id) => !keptOptionIds.has(id))
        .map((id) => ({ id, deleted: true })),
    ]
    if (payload.options.some((option) => !option.deleted && !option.values.length)) {
      setError('Cada opção precisa de ao menos um valor (separados por vírgula).')
      return
    }

    const saved = await runWrite(
      () => (form.id
        ? updateProduct(session.token, form.id, payload)
        : createProduct(session.token, payload)),
      form.id ? 'Produto atualizado na loja.' : 'Produto criado na loja.',
    )
    if (saved) setForm(emptyForm)
  }

  const removeProduct = async (product) => {
    if (!window.confirm(`Excluir "${product.name}" da loja? Essa ação não tem desfazer.`)) return
    const removed = await runWrite(
      () => deleteProduct(session.token, product.id),
      'Produto excluído da loja.',
    )
    if (removed && form.id === product.id) setForm(emptyForm)
  }

  const submitCategory = async (event) => {
    event.preventDefault()
    const name = categoryName.trim()
    if (!name) return
    const created = await runWrite(
      () => createCategory(session.token, { name, slug: slugify(name), use_in_menu: true }),
      'Categoria criada.',
    )
    if (created) setCategoryName('')
  }

  const removeCategory = async (category) => {
    if (!window.confirm(`Excluir a categoria "${category.name}"?`)) return
    await runWrite(
      () => deleteCategory(session.token, category.id),
      'Categoria excluída.',
    )
  }

  const categoryNameById = new Map(catalog.categories.map((category) => [category.id, category.name]))

  return (
    <section className="admin-page">
      <div className="admin-head">
        <div>
          <span className="eyebrow">ÁREA ADMINISTRATIVA</span>
          <h1>Catálogo da loja</h1>
          <p>
            Você entrou como <strong>{session.user.firstname}</strong> ({session.user.email}).
            Salvar aqui altera a loja publicada; a API confere se a conta é administradora.
          </p>
        </div>
        <button
          className="button button-primary"
          type="button"
          onClick={() => {
            setForm(emptyForm)
            setError('')
            setFeedback('')
          }}
        >
          Novo produto
        </button>
      </div>

      {feedback && <p className="form-success" role="status">{feedback}</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}{' '}
          <button type="button" onClick={load} disabled={loading}>
            Tentar novamente
          </button>
        </p>
      )}
      {catalog.restricted && (
        <p className="admin-note" role="status">
          Sua conta não é administradora: a lista mostra só os produtos públicos
          e salvar será recusado pela API.
        </p>
      )}

      <div className="admin-grid">
        <div className="admin-card">
          <h2>{form.id ? `Editar produto #${form.id}` : 'Novo produto'}</h2>
          <form className="admin-form" onSubmit={submitProduct}>
            <label>
              Nome
              <input required value={form.name} onChange={updateField('name')} />
            </label>
            <label>
              Slug (endereço)
              <input required value={form.slug} onChange={updateField('slug')} />
            </label>
            <div className="form-row">
              <label>
                Preço (R$)
                <input
                  required
                  inputMode="decimal"
                  placeholder="199,90"
                  value={form.price}
                  onChange={updateField('price')}
                />
              </label>
              <label>
                Preço com desconto (R$)
                <input
                  inputMode="decimal"
                  placeholder="Opcional"
                  value={form.priceWithDiscount}
                  onChange={updateField('priceWithDiscount')}
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Estoque
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={updateField('stock')}
                />
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.enabled} onChange={updateField('enabled')} />
                Visível na loja
              </label>
            </div>
            <label>
              Descrição
              <textarea rows="3" value={form.description} onChange={updateField('description')} />
            </label>
            <label>
              URL da imagem
              <input
                type="url"
                placeholder="https://..."
                value={form.imageUrl}
                onChange={updateField('imageUrl')}
              />
              <small>{form.id ? 'Trocar a URL substitui a imagem atual; limpar o campo remove a imagem.' : 'Opcional, mas produto sem imagem não aparece na vitrine.'}</small>
            </label>
            <fieldset className="admin-categories">
              <legend>Opções (tamanhos, cores)</legend>
              {form.options.map((option, index) => (
                <div key={option.id || `nova-${index}`} className="admin-option-row">
                  <label>
                    Título da opção
                    <input
                      value={option.title}
                      placeholder="Ex.: Tamanho"
                      onChange={(event) => updateOption(index, 'title', event.target.value)}
                    />
                  </label>
                  <label>
                    Tipo
                    <select
                      value={option.type}
                      onChange={(event) => updateOption(index, 'type', event.target.value)}
                    >
                      <option value="text">Texto</option>
                      <option value="color">Cor</option>
                    </select>
                  </label>
                  <label>
                    Valores (separados por vírgula)
                    <input
                      value={option.valuesText}
                      placeholder="Ex.: P, M, G"
                      onChange={(event) => updateOption(index, 'valuesText', event.target.value)}
                    />
                  </label>
                  <button type="button" onClick={() => removeOption(index)} disabled={saving}>
                    Remover opção
                  </button>
                </div>
              ))}
              <button type="button" onClick={addOption} disabled={saving}>
                Adicionar opção
              </button>
            </fieldset>
            <fieldset className="admin-categories">
              <legend>Categorias</legend>
              {catalog.categories.map((category) => (
                <label key={category.id} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.categoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                  />
                  {category.name}
                </label>
              ))}
              {!catalog.categories.length && <small>Nenhuma categoria cadastrada ainda.</small>}
            </fieldset>
            <div className="admin-form-actions">
              <button className="button button-primary" type="submit" disabled={saving}>
                {saving ? 'Salvando...' : form.id ? 'Salvar alterações' : 'Criar produto'}
              </button>
              {form.id && (
                <button className="button admin-button-ghost" type="button" onClick={() => setForm(emptyForm)}>
                  Cancelar edição
                </button>
              )}
            </div>
          </form>

          <h2 className="admin-subtitle">Categorias</h2>
          <form className="admin-category-form" onSubmit={submitCategory}>
            <input
              aria-label="Nome da nova categoria"
              placeholder="Nova categoria"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
            />
            <button className="button button-primary" type="submit" disabled={saving}>
              Adicionar
            </button>
          </form>
          <ul className="admin-category-list">
            {catalog.categories.map((category) => (
              <li key={category.id}>
                <span>{category.name}{category.use_in_menu ? '' : ' (fora do menu)'}</span>
                <button
                  type="button"
                  onClick={() => setEditingCategory({ ...category })}
                  disabled={saving}
                >
                  Editar
                </button>
                <button type="button" onClick={() => removeCategory(category)} disabled={saving}>
                  Excluir
                </button>
              </li>
            ))}
          </ul>
          {editingCategory && (
            <form className="admin-category-form" onSubmit={submitCategoryEdit}>
              <input
                aria-label="Nome da categoria"
                value={editingCategory.name}
                onChange={(event) => setEditingCategory({ ...editingCategory, name: event.target.value })}
              />
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(editingCategory.use_in_menu)}
                  onChange={(event) => setEditingCategory({ ...editingCategory, use_in_menu: event.target.checked })}
                />
                No menu
              </label>
              <button className="button button-primary" type="submit" disabled={saving}>
                Salvar categoria
              </button>
              <button type="button" onClick={() => setEditingCategory(null)} disabled={saving}>
                Cancelar
              </button>
            </form>
          )}
        </div>

        <div className="admin-card">
          <h2>Produtos ({catalog.products.length})</h2>
          {loading ? (
            <p>Carregando catálogo...</p>
          ) : (
            <ul className="admin-product-list">
              {catalog.products.map((product) => (
                <li key={product.id} className={form.id === product.id ? 'admin-product-editing' : ''}>
                  {product.images?.[0]?.content && (
                    <img src={product.images[0].content.startsWith('/media/') ? `${API_BASE_URL}${product.images[0].content}` : product.images[0].content} alt="" width="64" height="64" loading="lazy" decoding="async" />
                  )}
                  <div className="admin-product-info">
                    <strong>{product.name}</strong>
                    <span>
                      {formatPrice(product.price_with_discount > 0 ? product.price_with_discount : product.price)}
                      {' · '}estoque {product.stock}
                      {' · '}{product.enabled ? 'visível' : 'oculto'}
                    </span>
                    <span>
                      {(product.category_ids || [])
                        .map((id) => categoryNameById.get(id))
                        .filter(Boolean)
                        .join(', ') || 'Sem categoria'}
                    </span>
                  </div>
                  <div className="admin-product-actions">
                    <button type="button" onClick={() => setForm(formFromProduct(product))}>
                      Editar
                    </button>
                    <button type="button" onClick={() => removeProduct(product)} disabled={saving}>
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
              {!catalog.products.length && <li>Nenhum produto cadastrado na API.</li>}
            </ul>
          )}
          <p className="admin-note">
            A lista inclui produtos ocultos (marcados como "oculto"): dá para
            editar, reabilitar marcando "Visível na loja" ou excluir por aqui.
          </p>
        </div>
      </div>
    </section>
  )
}
