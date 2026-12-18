/**
 * Grade de cartões de produto.
 * Só distribui os produtos em ProductCards repassando navegação e
 * addToCart; quem decide quais produtos entram é a página que a usa.
 */
import ProductCard from './ProductCard.jsx'

export default function ProductListing({ products, navigate, addToCart, className = 'product-grid' }) {
  return (
    <div className={className}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          navigate={navigate}
          addToCart={addToCart}
        />
      ))}
    </div>
  )
}
