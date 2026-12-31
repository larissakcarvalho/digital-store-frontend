/**
 * Componente raiz da loja e coordenador de estado compartilhado.
 *
 * Este fork parte do projeto-base da Digital College; a implementação aqui
 * é da autora do fork. Não há biblioteca de rotas: a navegação usa a History
 * API (pushState/popstate) e este componente decide qual página renderizar a
 * partir do caminho atual, aceitando rotas em português e inglês
 * (/produtos e /products, /produto/:id e /product/:id) porque os links
 * compartilhados podem vir em qualquer um dos dois formatos.
 *
 * Também concentra o que várias páginas precisam ao mesmo tempo: catálogo
 * (da API, com fallback local), termo de busca, sacola de compras e avisos
 * temporários (toast). Páginas e componentes recebem tudo por props, sem
 * estado global externo, o que mantém o fluxo de dados fácil de seguir.
 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { categories as localCategories, products as localProducts } from './data/products'
import { fetchCatalogProducts } from './services/productApi'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import InstitutionalPage, { institutionalPaths, institutionalTitles } from './pages/InstitutionalPage.jsx'
import Layout from './pages/Layout.jsx'
import { clearSession, loadSession, saveSession } from './services/authApi'
import { refreshCartItems, safeReturnTo, sanitizeCartItems } from './services/session'

// Páginas sob demanda (code splitting): quem só abre a home não baixa
// admin, login, catálogo e detalhe no primeiro carregamento.
const CatalogPage = lazy(() => import('./pages/CatalogPage.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'))
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
import './App.css'

/**
 * Estado principal da aplicação.
 *
 * O catálogo começa com os dados locais de demonstração para a loja nunca
 * abrir vazia enquanto a API responde; quando a API retorna, os produtos e
 * categorias dela substituem os locais. A sacola é restaurada do
 * localStorage já na inicialização (com validação mínima de formato, pois o
 * conteúdo salvo pode estar corrompido ou ser de uma versão antiga).
 */
function App() {
  const [route, setRoute] = useState(() => window.location.pathname + window.location.search)
  const [products, setProducts] = useState(localProducts)
  const [categories, setCategories] = useState(localCategories)
  const [catalogState, setCatalogState] = useState({ status: 'loading' })
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [search, setSearch] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('filter') || params.get('q') || ''
  })
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('digital-store.cart.v1') || '[]')
      // Validação item a item: sacola corrompida/adulterada não quebra a tela.
      return sanitizeCartItems(saved)
    } catch {
      return []
    }
  })
  const [cartOpen, setCartOpen] = useState(false)
  // Sessão restaurada da aba (sessionStorage): recarregar não desloga,
  // fechar a aba encerra. Token vencido já é descartado na leitura.
  const [session, setSession] = useState(() => loadSession())
  const [notice, setNotice] = useState('')

  useEffect(() => {
  // Busca o catálogo na API com limite de tempo: se a API demorar mais de
  // 12s ou falhar, a loja volta ao catálogo local de demonstração em vez de
  // ficar carregando para sempre. O AbortController cancela a requisição ao
  // desmontar ou ao tentar de novo (catalogAttempt), evitando que uma
  // resposta antiga sobrescreva uma mais nova. Abortos que não foram por
  // timeout são ignorados porque significam apenas "efeito substituído".
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12000)

    fetchCatalogProducts(controller.signal)
      .then(({ products: apiProducts, categories: apiCategories }) => {
        setProducts(apiProducts)
        setCategories(apiCategories.length ? ['Todos', ...apiCategories] : localCategories)
        setCatalogState({ status: 'api', count: apiProducts.length })
      })
      .catch(() => {
        if (controller.signal.aborted && !timedOut) return
        setProducts(localProducts)
        setCategories(localCategories)
        setCatalogState({
          status: 'fallback',
          message: timedOut ? 'A conexão com o catálogo demorou demais.' : 'O catálogo online está indisponível no momento.',
        })
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [catalogAttempt])

  useEffect(() => {
  // Mantém a rota sincronizada com os botões voltar/avançar do navegador:
  // sem ouvir popstate, a URL mudaria mas a página exibida continuaria a
  // anterior. A busca também é relida da URL para refletir o link aberto.
    const syncRoute = () => {
      const currentRoute = window.location.pathname + window.location.search
      const params = new URLSearchParams(window.location.search)
      setRoute(currentRoute)
      setSearch(params.get('filter') || params.get('q') || '')
    }
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  useEffect(() => {
    try {
  // Persiste a sacola a cada mudança para ela sobreviver a recarregar a
  // página. A chave tem versão (v1) para uma futura mudança de formato não
  // quebrar sacolas salvas. Se o armazenamento estiver indisponível (modo
  // privado, cota cheia), a sacola segue funcionando só na sessão.
      window.localStorage.setItem('digital-store.cart.v1', JSON.stringify(cartItems))
    } catch {
      // Sem armazenamento disponível, a sacola continua funcionando na sessão.
    }
  }, [cartItems])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  /**
   * Navegação interna sem recarregar a página.
   *
   * Cliques com Ctrl/Cmd/Shift/Alt são deixados para o navegador (abrir em
   * nova aba/janela), como a pessoa espera de um link. Nos demais casos,
   * pushState troca a URL, a rota e a busca são atualizadas a partir do
   * destino, a sacola é fechada e a página volta ao topo.
   */
  const navigate = (event, destination) => {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event?.preventDefault()
    window.history.pushState({}, '', destination)
    setRoute(destination)
    const params = new URL(destination, window.location.origin).searchParams
    setSearch(params.get('filter') || params.get('q') || '')
    setCartOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Deriva da rota atual tudo o que a renderização precisa: caminho, busca,
  // categoria selecionada e produto aberto. Centralizar aqui evita cada
  // página reinterpretar a URL do seu jeito.
  const location = useMemo(() => new URL(route, window.location.origin), [route])
  const routePath = location.pathname
  const searchTerm = location.searchParams.get('filter') || location.searchParams.get('q') || ''
  const selectedCategory = location.searchParams.get('categoria') || location.searchParams.get('category') || 'Todos'
  const productId = routePath.match(/^\/(?:produto|product)\/([^/]+)$/)?.[1] || ''
  const selectedProduct = products.find((product) => product.id === productId)
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const isCatalog = routePath === '/produtos' || routePath === '/products'
  const isLogin = routePath === '/login'
  const isRegister = routePath === '/cadastro' || routePath === '/register'
  const isAdmin = routePath === '/admin'
  const returnTo = location.searchParams.get('voltar') || ''
  const institutionalTitle = institutionalTitles[routePath]
  // Página não encontrada é o que sobra: nem catálogo, nem produto, nem
  // página institucional, nem home. As institucionais precisam entrar nesta
  // conta: sem isso, elas renderizavam certo, mas caíam no título de
  // "Página não encontrada" (e no tratamento de erro) por exclusão.
  // Link direto de produto que só existe na API: enquanto o catálogo carrega,
  // é "carregando", não 404 momentâneo.
  const isProductLoading = Boolean(productId) && !selectedProduct && catalogState.status === 'loading'
  const isNotFound = !isCatalog && !selectedProduct && !isProductLoading && !institutionalTitle && !isLogin && !isRegister && !isAdmin && routePath !== '/'

  useEffect(() => {
    const base = 'Digital Store'
  // Título da aba acompanha a página: ajuda quem usa várias abas e leitores
  // de tela a saber onde está, já que a SPA não troca de documento.
    document.title = isNotFound
      ? `Página não encontrada | ${base}`
      : selectedProduct
        ? `${selectedProduct.name} | ${base}`
        : isAdmin
          ? `Área administrativa | ${base}`
          : isLogin
            ? `Entrar | ${base}`
            : isRegister
              ? `Criar conta | ${base}`
              : isCatalog
                ? `Produtos | ${base}`
          : institutionalTitle
            ? `${institutionalTitle} | ${base}`
            : `${base} | Seu próximo passo começa aqui`
  }, [institutionalTitle, isAdmin, isCatalog, isLogin, isNotFound, isRegister, selectedProduct])

  useEffect(() => {
    // SEO de SPA: canonical e robots acompanham a rota em vez de apontarem
    // sempre para a home. Admin/login/cadastro/404 levam noindex.
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.href = `${window.location.origin}${routePath === '/' ? '/' : routePath}`
    let robots = document.querySelector('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content = isAdmin || isLogin || isRegister || isNotFound ? 'noindex, nofollow' : 'index, follow'
    const ogUrl = document.querySelector('meta[property="og:url"]')
    if (ogUrl) ogUrl.content = `${window.location.origin}${routePath}`
    // Descrição e título social acompanham a página (produto inclusive):
    // sem isso, toda rota compartilhada/indexada parecia a home.
    const descricao = selectedProduct
      ? `${selectedProduct.name} na Digital Store: veja preço, tamanhos e cores disponíveis.`
      : isCatalog
        ? 'Catálogo da Digital Store: tênis, roupas e acessórios com filtro por categoria, preço e tamanho.'
        : 'Digital Store: encontre tênis, roupas e acessórios com estilo, conforto e condições especiais.'
    const metaDescricao = document.querySelector('meta[name="description"]')
    if (metaDescricao) metaDescricao.content = descricao
    const ogDescricao = document.querySelector('meta[property="og:description"]')
    if (ogDescricao) ogDescricao.content = descricao
    const ogTitulo = document.querySelector('meta[property="og:title"]')
    if (ogTitulo) ogTitulo.content = document.title
  }, [isAdmin, isCatalog, isLogin, isNotFound, isRegister, routePath, selectedProduct])

  // Preço da sacola acompanha o catálogo atual (sem preço congelado antigo).
  useEffect(() => {
    setCartItems((items) => refreshCartItems(items, products))
  }, [products])

  // Escape fecha a sacola de qualquer lugar da página.
  useEffect(() => {
    if (!cartOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setCartOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cartOpen])

  // Na troca de rota, o foco vai para o título da nova página (leitor de
  // tela e teclado não ficam presos no link clicado). A primeira carga é
  // poupada para não roubar o foco de quem acabou de abrir o site.
  const firstRouteRef = useRef(true)
  useEffect(() => {
    if (firstRouteRef.current) {
      firstRouteRef.current = false
      return
    }
    const heading = document.querySelector('main h1')
    if (heading) {
      heading.setAttribute('tabindex', '-1')
      heading.focus({ preventScroll: true })
    }
  }, [routePath])

  // A busca vira parâmetro na URL do catálogo (filter) em vez de estado
  // escondido: assim o resultado pode ser compartilhado, recarregado e
  // navegado com voltar/avançar.
  const submitSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (search.trim()) params.set('filter', search.trim())
    navigate(null, `/products${params.size ? `?${params.toString()}` : ''}`)
  }

  /**
   * Adiciona um item à sacola, agrupando por produto + tamanho + cor.
   *
   * A chave composta faz o mesmo produto em tamanhos/cores diferentes ocupar
   * linhas separadas, enquanto repetir exatamente a mesma combinação só
   * aumenta a quantidade. Ao adicionar, a sacola abre e um aviso confirma a
   * ação, porque o clique acontece longe do ícone da sacola.
   */
  const addToCart = (product, size, color, quantity = 1) => {
    setCartItems((items) => {
      const key = `${product.id}-${size || 'unico'}-${color || ''}`
      const existingItem = items.find((item) => item.key === key)
      if (existingItem) {
        return items.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
        )
      }
      return [...items, { key, product, size, color, quantity }]
    })
    setNotice(`${product.name} adicionado à sacola${quantity > 1 ? ` (${quantity} unidades)` : ''}`)
    setCartOpen(true)
  }

  // Quantidade que chega a zero remove a linha: é o comportamento esperado
  // do botão "−" na sacola, sem precisar de uma confirmação extra.
  const updateQuantity = (key, change) => {
    setCartItems((items) =>
      items
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + change } : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  const removeFromCart = (key) => {
    setCartItems((items) => items.filter((item) => item.key !== key))
  }

  // Monta o link do catálogo já filtrado por categoria; "Todos" não leva
  // parâmetro para a URL ficar limpa e ser a forma canônica do catálogo.
  const collectionLink = (category = 'Todos') =>
    `/produtos${category === 'Todos' ? '' : `?categoria=${encodeURIComponent(category)}`}`

  const handleAuthenticated = (newSession) => {
    saveSession(newSession)
    setSession(newSession)
    setNotice(`Olá, ${newSession.user.firstname}! Você entrou na sua conta.`)
  }

  const handleLogout = () => {
    clearSession()
    setSession(null)
    setNotice('Você saiu da sua conta.')
    navigate(null, '/')
  }

  const header = (
    <Header
      navigate={navigate}
      search={search}
      setSearch={setSearch}
      submitSearch={submitSearch}
      setNotice={setNotice}
      routePath={routePath}
      route={route}
      isCatalog={isCatalog}
      productId={productId}
      cartCount={cartCount}
      cartItems={cartItems}
      cartOpen={cartOpen}
      setCartOpen={setCartOpen}
      updateQuantity={updateQuantity}
      removeFromCart={removeFromCart}
      session={session}
      onLogout={handleLogout}
    />
  )

  // Escolha da página pela rota. A ordem importa: catálogo e produto têm
  // prioridade, depois as páginas institucionais conhecidas, a home e, por
  // fim, a página de "não encontrado". ProductPage recebe key pelo id para
  // remontar (zerando tamanho/quantidade escolhidos) ao trocar de produto.
  const page = isLogin || isRegister ? (
    <AuthPage
      mode={isRegister ? 'register' : 'login'}
      navigate={navigate}
      onAuthenticated={handleAuthenticated}
      returnTo={safeReturnTo(returnTo)}
    />
  ) : isAdmin ? (
    session ? (
      <AdminPage
        session={session}
        navigate={navigate}
        onCatalogChanged={() => setCatalogAttempt((attempt) => attempt + 1)}
        onSessionExpired={() => {
          clearSession()
          setSession(null)
        }}
      />
    ) : (
      <section className="not-found">
        <span className="eyebrow">ÁREA RESTRITA</span>
        <h1>Entre para administrar a loja.</h1>
        <p>A edição do catálogo exige login com o e-mail administrador.</p>
        <a className="button button-primary" href="/login?voltar=/admin" onClick={(event) => navigate(event, '/login?voltar=/admin')}>Entrar</a>
      </section>
    )
  ) : isCatalog ? (
    <CatalogPage
      products={products}
      categories={categories}
      selectedCategory={selectedCategory}
      searchTerm={searchTerm}
      navigate={navigate}
      collectionLink={collectionLink}
    />
  ) : selectedProduct ? (
    <ProductPage
      key={selectedProduct.id}
      product={selectedProduct}
      products={products}
      navigate={navigate}
      addToCart={addToCart}
      setNotice={setNotice}
    />
  ) : isProductLoading ? (
    <section className="not-found" role="status" aria-live="polite">
      <span className="eyebrow">CARREGANDO</span>
      <h1>Buscando este produto...</h1>
      <p>Conectando ao catálogo para abrir o produto do link.</p>
    </section>
  ) : institutionalPaths.includes(routePath) ? (
    <InstitutionalPage path={routePath} navigate={navigate} />
  ) : routePath === '/' ? (
    <HomePage products={products} navigate={navigate} collectionLink={collectionLink} addToCart={addToCart} />
  ) : (
    <section className="not-found">
      <span className="eyebrow">OPS!</span>
      <h1>Não encontramos essa página.</h1>
      <p>Mas ainda dá tempo de encontrar seu próximo favorito.</p>
      <a className="button button-primary" href="/" onClick={(event) => navigate(event, '/')}>Voltar para a página inicial</a>
    </section>
  )

  return (
    <Layout
      header={header}
      footer={<Footer navigate={navigate} />}
      notice={notice}
      overlayOpen={cartOpen}
      onDismissOverlay={() => setCartOpen(false)}
    >
      {/* Faixa de status do catálogo: deixa explícito se os produtos vêm da
          API ou do catálogo local de demonstração (fallback), com opção de
          tentar de novo. aria-live anuncia a mudança para leitores de tela.
          Ela some na página não encontrada para não poluir o erro e nas
          institucionais, onde o status do catálogo não acrescenta nada ao
          texto fixo. */}
      {!isNotFound && !institutionalTitle && !isLogin && !isRegister && !isAdmin && (
      <div className={`catalog-status catalog-status-${catalogState.status}`} role="status" aria-live="polite">
        {catalogState.status === 'loading' && <span>Conectando ao catálogo de produtos...</span>}
        {catalogState.status === 'api' && (
          <span>
            Catálogo conectado à API: {catalogState.count} produtos.
          </span>
        )}
        {catalogState.status === 'fallback' && (
          <>
            <span>{catalogState.message} Exibindo o catálogo de demonstração.</span>
            <button type="button" onClick={() => setCatalogAttempt((attempt) => attempt + 1)}>Tentar novamente</button>
          </>
        )}
      </div>
      )}
      <Suspense fallback={<p role="status">Carregando página...</p>}>{page}</Suspense>
    </Layout>
  )
}

export default App
