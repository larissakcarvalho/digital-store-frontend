/**
 * Cabeçalho da loja: busca, conta, sacola e navegação.
 *
 * É um componente controlado: busca, sacola, rota e sessão vivem no App e
 * chegam por props; aqui ficam só os estados visuais do próprio cabeçalho
 * (menu mobile e busca mobile abertos). Sem sessão, os links levam para
 * cadastro e login reais; com sessão, mostram o nome, o atalho para a área
 * administrativa e o sair. Pedidos e pagamento seguem demonstrativos.
 */
import { useEffect, useRef, useState } from 'react'
import { colorName, formatPrice } from '../data/products'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import miniCart from '../../assets/mini-cart.svg'

export default function Header({
  navigate,
  search,
  setSearch,
  submitSearch,
  setNotice,
  routePath,
  route,
  isCatalog,
  productId,
  cartCount,
  cartItems,
  cartOpen,
  setCartOpen,
  updateQuantity,
  removeFromCart,
  session,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const cartButtonRef = useRef(null)
  // Escape fecha menu/busca/sacola e devolve o foco ao botão que abriu.
  useEffect(() => {
    if (!menuOpen && !mobileSearchOpen && !cartOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (cartOpen) {
        setCartOpen(false)
        cartButtonRef.current?.focus()
      } else if (menuOpen) {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      } else {
        setMobileSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cartOpen, menuOpen, mobileSearchOpen, setCartOpen])
  // Navegar sempre fecha menu e busca mobile: sem isso, a gaveta continuaria
  // aberta por cima da página nova no celular.
  const handleNavigate = (event, destination) => {
    navigate(event, destination)
    setMenuOpen(false)
    setMobileSearchOpen(false)
  }

  return (
    <>
      <div className="topline">
        <span>Frete grátis para compras acima de R$ 299</span>
        <a href="/produtos" onClick={(event) => handleNavigate(event, '/produtos')}>
          Confira as novidades <Icon name="arrow" size={15} />
        </a>
      </div>
      <header className="site-header">
        <div className={`header-main ${mobileSearchOpen ? 'mobile-search-open' : ''}`}>
          <button
            ref={menuButtonRef}
            type="button"
            className="icon-button mobile-menu-button"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <Logo navigate={handleNavigate} />
          <form className="search-form" role="search" onSubmit={(event) => {
            submitSearch(event)
            setMenuOpen(false)
            setMobileSearchOpen(false)
          }}>
            <input
              aria-label="Buscar produtos"
              placeholder="Buscar produto..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button type="submit" aria-label="Pesquisar"><Icon name="search" size={20} /></button>
          </form>
          <div className="header-actions">
            <div className="account-links">
              {session ? (
                <>
                  <span className="account-greeting">Olá, {session.user.firstname}</span>
                  <a className="account-link" href="/admin" onClick={(event) => handleNavigate(event, '/admin')}>Admin</a>
                  <button className="account-login account-logout" type="button" onClick={onLogout}>Sair</button>
                </>
              ) : (
                <>
                  <a className="account-link" href="/cadastro" onClick={(event) => handleNavigate(event, '/cadastro')}>Cadastre-se</a>
                  <a className="account-login" href="/login" onClick={(event) => handleNavigate(event, '/login')}>Entrar</a>
                </>
              )}
            </div>
            <button
              className="icon-button mobile-search-button"
              aria-label={mobileSearchOpen ? 'Fechar busca' : 'Buscar produtos'}
              aria-expanded={mobileSearchOpen}
              type="button"
              onClick={() => {
                setMobileSearchOpen(!mobileSearchOpen)
                setMenuOpen(false)
              }}
            >
              <Icon name={mobileSearchOpen ? 'close' : 'search'} />
            </button>
            <div className="cart-wrap">
              <button
                ref={cartButtonRef}
                type="button"
                className="icon-button cart-button"
                aria-label={cartCount === 1 ? 'Sacola, 1 item' : `Sacola, ${cartCount} itens`}
                aria-expanded={cartOpen}
                onClick={() => setCartOpen(!cartOpen)}
              >
                <img src={miniCart} alt="" aria-hidden="true" />
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </button>
              {/* Popover da sacola: lista os itens agrupados pelo App, permite
                  ajustar quantidade/remover e mostra o subtotal. "Continuar
                  compra" só avisa que o pagamento é demonstrativo; a sacola
                  permanece salva no navegador. */}
              {cartOpen && (
                <div className="cart-popover" role="dialog" aria-label="Sua sacola">
                  <div className="cart-popover-head">
                    <strong>Sua sacola</strong>
                    <button className="plain-icon" type="button" aria-label="Fechar sacola" onClick={() => setCartOpen(false)}>
                      <Icon name="close" size={18} />
                    </button>
                  </div>
                  {cartItems.length === 0 ? (
                    <p className="empty-cart">Sua sacola está vazia.</p>
                  ) : (
                    <>
                      <div className="cart-items">
                        {cartItems.map((item) => (
                          <div className="cart-item" key={item.key}>
                            <img src={item.product.image} alt="" width="64" height="64" loading="lazy" decoding="async" />
                            <div className="cart-item-info">
                              <strong>{item.product.name}</strong>
                              {item.size && <span>Tamanho {item.size}</span>}
                              {item.color && <span>Cor: {colorName(item.color)} <i className="cart-color-swatch" style={{ backgroundColor: item.color }} /></span>}
                              <span>{formatPrice(item.product.price)}</span>
                              <div className="quantity-control">
                                <button type="button" aria-label="Diminuir quantidade" onClick={() => updateQuantity(item.key, -1)}>−</button>
                                <span>{item.quantity}</span>
                                <button type="button" aria-label="Aumentar quantidade" onClick={() => updateQuantity(item.key, 1)}>+</button>
                              </div>
                              <button type="button" className="cart-remove" aria-label={`Remover ${item.product.name} da sacola`} onClick={() => removeFromCart(item.key)}>
                                Remover
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="cart-total">
                        <span>Subtotal</span>
                        <strong>{formatPrice(cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0))}</strong>
                      </div>
                      <button className="button button-primary cart-checkout" type="button" onClick={() => setNotice('Loja de demonstração: o pagamento ainda não está disponível. Sua sacola ficou salva neste navegador.')}>
                        Continuar compra
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        {menuOpen && <button type="button" className="menu-backdrop" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
        {/* Navegação principal; no mobile vira gaveta lateral (nav-open).
            O item ativo é calculado da rota para a pessoa saber onde está,
            incluindo o caso especial de "Categorias" (catálogo com
            categoria=Todos), que não deve acender junto com "Produtos". */}
        <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Navegação principal">
          <div className="mobile-nav-heading">
            <strong>Olá! Boas compras.</strong>
            <button type="button" className="plain-icon" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}>
              <Icon name="close" size={20} />
            </button>
          </div>
          <a className={!isCatalog && !productId && routePath === '/' ? 'active' : ''} href="/" onClick={(event) => handleNavigate(event, '/')}>Home</a>
          <a className={isCatalog && route !== '/products?categoria=Todos' && route !== '/produtos?categoria=Todos' ? 'active' : ''} href="/products" onClick={(event) => handleNavigate(event, '/products')}>Produtos</a>
          <a className={route === '/products?categoria=Todos' || route === '/produtos?categoria=Todos' ? 'active' : ''} href="/products?categoria=Todos" onClick={(event) => handleNavigate(event, '/products?categoria=Todos')}>Categorias</a>
          <a href="/pedidos" onClick={(event) => {
            event.preventDefault()
            setNotice('Loja de demonstração: a área de pedidos ainda não está disponível.')
            setMenuOpen(false)
          }}>Meus Pedidos</a>
          <div className="mobile-nav-account">
            {session ? (
              <>
                <button type="button" onClick={(event) => handleNavigate(event, '/admin')}>Área administrativa</button>
                <button type="button" onClick={() => {
                  setMenuOpen(false)
                  onLogout()
                }}>Sair ({session.user.firstname})</button>
              </>
            ) : (
              <>
                <button type="button" onClick={(event) => handleNavigate(event, '/cadastro')}>Cadastre-se</button>
                <button type="button" onClick={(event) => handleNavigate(event, '/login')}>Entrar</button>
              </>
            )}
          </div>
        </nav>
      </header>
    </>
  )
}
