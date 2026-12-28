/**
 * Página de catálogo: listagem de produtos com busca, filtros e ordenação.
 *
 * Categoria e termo de busca chegam pela URL (props vindas do App), para o
 * link poder ser compartilhado; já faixa de preço e ordenação são estado
 * local da página, pois são refinamentos passageiros da visita. A filtragem
 * acontece no cliente sobre o catálogo já carregado, o que mantém a resposta
 * imediata sem novas chamadas à API a cada clique.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { compareByRating } from '../services/session'
import FilterGroup from '../components/FilterGroup.jsx'
import Icon from '../components/Icon.jsx'
import ProductListing from '../components/ProductListing.jsx'
import Section from '../components/Section.jsx'

// Faixas de preço dos filtros. minExclusive evita sobreposição nas bordas:
// R$ 200 pertence só à primeira faixa, R$ 400 só à segunda.
const priceOptions = [
  { label: 'Até R$ 200', value: '0-200', min: 0, max: 200 },
  { label: 'R$ 200 a R$ 400', value: '200-400', min: 200, max: 400, minExclusive: true },
  { label: 'Acima de R$ 400', value: '400+', min: 400, max: Infinity, minExclusive: true },
]

/**
 * Lista os produtos que passam por categoria + busca + preço, ordenados.
 *
 * A busca ignora acentos e maiúsculas ("tenis" encontra "Tênis") e procura
 * em nome, categoria e tipo. Ordenar por avaliação usa rating, que só os
 * produtos locais têm; os da API (rating null) vão para o fim nessa ordem.
 * No mobile, os filtros viram uma gaveta (drawer) aberta pelo botão
 * "Filtrar", com fundo clicável para fechar.
 */
export default function CatalogPage({ products, categories, selectedCategory, searchTerm, navigate, collectionLink }) {
  const [sortBy, setSortBy] = useState('relevance')
  const [mobileFilters, setMobileFilters] = useState(false)
  const [priceRanges, setPriceRanges] = useState([])
  const filteredProducts = useMemo(() => {
    // Remove acentos para que a busca aceite, por exemplo, "tenis" e "tênis".
    const normalizeText = (value) =>
      value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const normalizedSearch = normalizeText(searchTerm)
    const matching = products.filter((product) => {
      const matchesCategory = selectedCategory === 'Todos' || product.category === selectedCategory || product.type === selectedCategory
      const matchesSearch = !normalizedSearch || normalizeText(`${product.name} ${product.category} ${product.type} ${product.description || ''}`).includes(normalizedSearch)
      const matchesPrice = priceRanges.length === 0 || priceRanges.some((range) => {
        const option = priceOptions.find((priceOption) => priceOption.value === range)
        const aboveMinimum = option?.minExclusive
          ? product.price > option.min
          : option && product.price >= option.min
        return Boolean(option && aboveMinimum && product.price <= option.max)
      })
      return matchesCategory && matchesSearch && matchesPrice
    })
    if (sortBy === 'price-low') return [...matching].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-high') return [...matching].sort((a, b) => b.price - a.price)
    if (sortBy === 'rating') return [...matching].sort(compareByRating)
    return matching
  }, [products, selectedCategory, searchTerm, sortBy, priceRanges])

// Liga/desliga uma faixa de preço; nenhuma faixa marcada = sem filtro.
  const togglePriceRange = (range) => {
    setPriceRanges((selected) =>
      selected.includes(range)
        ? selected.filter((item) => item !== range)
        : [...selected, range],
    )
  }

  const filterButtonRef = useRef(null)
  // Escape fecha a gaveta de filtros e devolve o foco ao botão Filtrar.
  useEffect(() => {
    if (!mobileFilters) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileFilters(false)
        filterButtonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileFilters])

  const heading = searchTerm
    ? `Resultados para “${searchTerm}”`
    : selectedCategory === 'Todos'
      ? 'Todos os produtos'
      : selectedCategory

  return (
    <section className="catalog-page section-wrap">
      <div className="breadcrumbs">
        <a href="/" onClick={(event) => navigate(event, '/')}>Home</a><Icon name="chevron" size={14} /><span>Produtos</span>
        {selectedCategory !== 'Todos' && <><Icon name="chevron" size={14} /><span>{selectedCategory}</span></>}
      </div>
      <div className="catalog-heading">
        <div><span className="eyebrow">ENCONTRE O SEU PRÓXIMO FAVORITO</span><h1>{heading}</h1></div>
      </div>
      <div className="catalog-toolbar">
        <button
          ref={filterButtonRef}
          type="button"
          className="filter-toggle"
          aria-expanded={mobileFilters}
          aria-controls="catalog-filters"
          onClick={() => setMobileFilters(!mobileFilters)}
        >
          <Icon name="filter" size={18} /> Filtrar
        </button>
        <label className="sort-control mobile-sort-control">
          <span>Ordenar por</span>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Ordenar produtos">
            <option value="relevance">Mais relevantes</option>
            <option value="price-low">Menor preço</option>
            <option value="price-high">Maior preço</option>
            <option value="rating">Melhor avaliação</option>
          </select>
        </label>
      </div>
      <div className="catalog-layout">
        {mobileFilters && (
          <button
            type="button"
            className="drawer-backdrop filter-backdrop"
            aria-label="Fechar filtros"
            onClick={() => setMobileFilters(false)}
          />
        )}
        <aside id="catalog-filters" className={`category-sidebar ${mobileFilters ? 'filters-open' : ''}`}>
          <label className="sort-control">
            <span>Ordenar por</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Ordenar produtos">
              <option value="relevance">Mais relevantes</option>
              <option value="price-low">Menor preço</option>
              <option value="price-high">Maior preço</option>
              <option value="rating">Melhor avaliação</option>
            </select>
          </label>
          <div className="filter-heading">
            <h2>Filtrar por</h2>
            <button type="button" className="filters-close" aria-label="Fechar filtros" onClick={() => setMobileFilters(false)}>
              <Icon name="close" size={20} />
            </button>
          </div>
          {/* Categoria é radio (escolha única) e navega para a URL da
              categoria, mantendo o filtro compartilhável; preço é checkbox
              porque várias faixas podem valer ao mesmo tempo. */}
          <FilterGroup
            title="Categoria"
            inputType="radio"
            name="product-category"
            options={categories.map((category) => ({
              text: category,
              value: category,
              count: category === 'Todos'
                ? products.length
                : products.filter((product) => product.category === category || product.type === category).length,
            }))}
            selectedValues={[selectedCategory]}
            onChange={(category) => {
              setMobileFilters(false)
              navigate(null, collectionLink(category))
            }}
          />
          <FilterGroup
            title="Preço"
            options={priceOptions.map(({ label, value }) => ({ text: label, value }))}
            selectedValues={priceRanges}
            onChange={togglePriceRange}
            className="price-filter-group"
          />
          <div className="filter-note"><span>Precisa de ajuda?</span><p>Escolha por categoria e encontre o que combina com você.</p></div>
          <button type="button" className="button button-primary filter-apply" onClick={() => setMobileFilters(false)}>Aplicar filtros</button>
        </aside>
        <Section
          title={filteredProducts.length === 1 ? '1 produto encontrado' : `${filteredProducts.length} produtos encontrados`}
          titleAlign="left"
          className="catalog-results"
        >
          {filteredProducts.length ? (
            <ProductListing products={filteredProducts} navigate={navigate} />
          ) : (
            <div className="no-results">
              <span className="eyebrow">NÃO ENCONTRAMOS</span>
              <h2>Nenhum produto por aqui.</h2>
              <p>Tente buscar por outro nome ou veja todos os produtos.</p>
              <a className="button button-primary" href="/produtos" onClick={(event) => navigate(event, '/produtos')}>Ver todos os produtos</a>
            </div>
          )}
        </Section>
      </div>
    </section>
  )
}