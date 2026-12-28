/**
 * Cartão de produto das listagens (home, catálogo e recomendados).
 *
 * Resume o produto (imagem, selo, categoria/tipo, avaliação se houver, preço
 * e parcelamento) e leva à página de detalhe. A imagem usa loading="lazy"
 * porque listagens têm muitos cards e nem todos aparecem na primeira tela.
 */
import { formatPrice } from '../data/products'
import Icon from './Icon.jsx'

export default function ProductCard({ product, navigate, addToCart }) {
  const productPath = `/product/${product.id}`
  // Produto com tamanho/cor não pode ir direto para a sacola pelo card:
  // o botão vira "Escolher opções" e leva ao detalhe para completar a escolha.
  const hasOptions = product.sizes.length > 0 || product.colors.length > 0

  return (
    <article className="product-card">
      <a className="product-card-image" href={productPath} onClick={(event) => navigate(event, productPath)}>
        {product.badge && <span className={`product-badge ${product.discount ? '' : 'badge-dark'}`}>{product.badge}</span>}
        <img src={product.image} alt={product.name} width="600" height="600" loading="lazy" decoding="async" />
        <span className="quick-view">Ver produto <Icon name="arrow" size={16} /></span>
      </a>
      <div className="product-card-info">
        <span className="product-category">{product.type && product.type !== product.category ? `${product.category} · ${product.type}` : product.category}</span>
        <a href={productPath} onClick={(event) => navigate(event, productPath)} className="product-name">{product.name}</a>
        {Number.isFinite(product.rating) && (
          <div className="product-card-rating" aria-label={`Avaliação ${product.rating.toFixed(1)} de 5`}>
            <span aria-hidden="true">★★★★★</span> {product.rating.toFixed(1)} {product.reviews != null && <small>({product.reviews})</small>}
          </div>
        )}
        <div className="card-price">
          {product.oldPrice > 0 && <del>{formatPrice(product.oldPrice)}</del>}
          <strong>{formatPrice(product.price)}</strong>
        </div>
        <span className="card-installment">ou 10x de {formatPrice(product.price / 10)} sem juros</span>
        {addToCart && (
          <button
            type="button"
            className="quick-add"
            onClick={() => hasOptions
              ? navigate(null, productPath)
              : addToCart(product)}
          >
            {hasOptions ? 'Escolher opções' : 'Adicionar à sacola'}
          </button>
        )}
      </div>
    </article>
  )
}
