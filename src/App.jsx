import { useEffect, useMemo, useState } from 'react'
import { categories as localCategories, products as localProducts } from './data/products'
import { fetchCatalogProducts } from './services/productApi'
import CatalogPage from './pages/CatalogPage.jsx'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import HomePage from './pages/HomePage.jsx'
import InstitutionalPage, { institutionalPaths } from './pages/InstitutionalPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import Layout from './pages/Layout.jsx'
import './App.css'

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
      return Array.isArray(saved)
        ? saved.filter((item) => item?.key && item?.product?.id && item.quantity > 0)
        : []
    } catch {
      return []
    }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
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

  const location = useMemo(() => new URL(route, window.location.origin), [route])
  const routePath = location.pathname
  const searchTerm = location.searchParams.get('filter') || location.searchParams.get('q') || ''
  const selectedCategory = location.searchParams.get('categoria') || location.searchParams.get('category') || 'Todos'
  const productId = routePath.match(/^\/(?:produto|product)\/([^/]+)$/)?.[1] || ''
  const selectedProduct = products.find((product) => product.id === productId)
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const isCatalog = routePath === '/produtos' || routePath === '/products'
  const isNotFound = !isCatalog && !selectedProduct && routePath !== '/'

  useEffect(() => {
    const base = 'Digital Store'
    document.title = isNotFound
      ? `Página não encontrada | ${base}`
      : selectedProduct
        ? `${selectedProduct.name} | ${base}`
        : isCatalog
          ? `Produtos | ${base}`
          : `${base} | Seu próximo passo começa aqui`
  }, [isCatalog, isNotFound, selectedProduct])

  const submitSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (search.trim()) params.set('filter', search.trim())
    navigate(null, `/products${params.size ? `?${params.toString()}` : ''}`)
  }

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

  const collectionLink = (category = 'Todos') =>
    `/produtos${category === 'Todos' ? '' : `?categoria=${encodeURIComponent(category)}`}`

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
    />
  )

  const page = isCatalog ? (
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
      {!isNotFound && (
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
      {page}
    </Layout>
  )
}

export default App
