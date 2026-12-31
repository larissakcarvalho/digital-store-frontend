// URL base da API: VITE_API_URL permite apontar para outro ambiente sem
// mexer no código; em desenvolvimento usa o proxy "/api" do Vite (ver
// vite.config.js) e, em produção, a API publicada na Vercel. Barras finais
// são removidas para não gerar "//v1/..." ao concatenar os caminhos.
/**
 * Integração do frontend com a API da Digital Store (digital-store-api).
 *
 * Responsabilidade única: buscar categorias e produtos e traduzir o formato
 * da API para o formato que os componentes já sabem exibir (o mesmo dos
 * dados locais de demonstração em src/data/products.js). Assim, páginas e
 * componentes não precisam saber se o produto veio da API ou do fallback.
 */
import { coletarTodasAsPaginas } from './paginacao.js'

export const API_BASE_URL = (import.meta.env.VITE_API_URL || (
  import.meta.env.DEV ? '/api' : 'https://backend-store-projeto.vercel.app'
))
  .replace(/\/+$/, '')

/**
 * Busca JSON na API tratando qualquer falha como "catálogo indisponível".
 *
 * O signal permite ao App cancelar a requisição (timeout ou nova tentativa).
 * Resposta não-OK ou corpo que não é JSON (por exemplo, uma página HTML de
 * erro do servidor) viram o mesmo erro amigável: quem visita não precisa ver
 * detalhe técnico, e o App usa esse erro para acionar o fallback local.
 */
async function fetchJson(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal })
  if (!response.ok) {
    throw new Error('O catálogo online está indisponível no momento.')
  }
  try {
    return await response.json()
  } catch {
    // A resposta não veio em JSON (ex.: página HTML): trata como indisponível,
    // sem expor a mensagem técnica do navegador para a visitante.
    throw new Error('O catálogo online está indisponível no momento.')
  }
}

/**
 * Converte um produto da API para o formato de exibição da loja.
 *
 * Decisões de tradução:
 * - category_ids viram nomes; a primeira categoria é a principal e a segunda
 *   vira o "type" exibido nos cards (ex.: Tênis · Corrida).
 * - Só há desconto quando price_with_discount é positivo e menor que o
 *   preço cheio; nesse caso price passa a ser o valor promocional e
 *   oldPrice guarda o cheio, como nos dados locais.
 * - rating/reviews ficam null porque a API não tem avaliações: os
 *   componentes escondem as estrelas em vez de inventar uma nota.
 * - Opções de cor e de tamanho são separadas pelo type da opção.
 * - Imagens servidas pela própria API (/media/...) ganham a URL base;
 *   URLs externas e caminhos do frontend são usados como vieram.
 * - Produto sem preço válido ou sem imagem retorna null e é descartado:
 *   melhor não exibir do que mostrar card quebrado na vitrine.
 */
function mapProduct(product, categoriesById) {
  const productCategories = (product.category_ids || [])
    .map((id) => categoriesById.get(id)?.name)
    .filter(Boolean)
  const category = productCategories[0] || 'Sem categoria'
  const originalPrice = Number(product.price)
  const discountedPrice = Number(product.price_with_discount)
  const hasDiscount = discountedPrice > 0 && discountedPrice < originalPrice
  const images = (product.images || [])
    .map((image) => image.content)
    .filter((image) => typeof image === 'string' && image.length > 0)
    .map((image) => image.startsWith('/media/') ? `${API_BASE_URL}${image}` : image)
  const options = product.options || []

  if (!Number.isFinite(originalPrice) || originalPrice < 0 || !images.length) return null

  return {
    id: String(product.id),
    name: product.name,
    category,
    type: productCategories[1] || category,
    price: hasDiscount ? discountedPrice : originalPrice,
    oldPrice: hasDiscount ? originalPrice : 0,
    discount: hasDiscount ? Math.round((1 - discountedPrice / originalPrice) * 100) : 0,
    rating: null,
    reviews: null,
    colors: options.filter((option) => option.type === 'color').flatMap((option) => option.values || []),
    sizes: options.filter((option) => option.type !== 'color').flatMap((option) => option.values || []),
    image: images[0],
    images,
    description: product.description || 'Produto disponível no catálogo da loja.',
    badge: hasDiscount ? `${Math.round((1 - discountedPrice / originalPrice) * 100)}% OFF` : '',
    source: 'api',
  }
}

/**
 * Busca o catálogo completo (categorias + produtos) em paralelo.
 *
 * A API devolve no máximo 100 itens por página; coletarTodasAsPaginas
 * segue buscando as próximas páginas até o total, para o produto 101 em
 * diante não sumir da vitrine em silêncio. A loja continua filtrando e
 * ordenando no cliente sobre o catálogo coletado. Se a API responder sem
 * nenhum produto aproveitável, isso é tratado como falha para o App
 * exibir o catálogo de demonstração em vez de uma loja vazia.
 */
export async function fetchCatalogProducts(signal) {
  const [categories, products] = await Promise.all([
    coletarTodasAsPaginas((pagina) => fetchJson(`/v1/category/search?limit=100&page=${pagina}`, signal)),
    coletarTodasAsPaginas((pagina) => fetchJson(`/v1/product/search?limit=100&page=${pagina}`, signal)),
  ])
  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const mappedProducts = products.map((product) => mapProduct(product, categoriesById)).filter(Boolean)

  if (!mappedProducts.length) {
    throw new Error('A API não retornou produtos disponíveis para exibição.')
  }

  return {
    products: mappedProducts,
    categories: categories.map((category) => category.name),
  }
}
