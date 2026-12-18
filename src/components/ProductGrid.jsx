/**
 * Alias de ProductListing mantido por compatibilidade com o projeto-base
 * da Digital College, cuja especificação previa um componente ProductGrid.
 * Repassa todas as props sem alterar nada.
 */
import ProductListing from './ProductListing.jsx'

export default function ProductGrid(props) {
  return <ProductListing {...props} />
}