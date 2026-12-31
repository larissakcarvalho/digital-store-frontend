/**
 * Autenticação e escrita do catálogo na API da Digital Store.
 *
 * Cadastro e login são públicos (POST /v1/user e POST /v1/user/token); o
 * login devolve um JWT que acompanha as escritas no cabeçalho
 * Authorization. Estar logado não basta para alterar a loja: a API confere
 * a cada escrita se o e-mail da conta está em ADMIN_EMAILS no servidor e
 * responde 403 para quem não é administrador. Por isso esta camada nunca
 * promete acesso admin — ela só mostra a resposta da API.
 */
import { API_BASE_URL } from './productApi'
import { coletarTodasAsPaginas } from './paginacao.js'
import { decodeTokenPayload, isTokenUsable } from './session'

const SESSION_KEY = 'digital-store.session.v1'

/** Erro com o status HTTP junto, para a tela distinguir 401 de 403. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

/**
 * Chamada JSON à API com token opcional.
 *
 * A mensagem de erro exibida é a que a API manda (campo message), porque
 * ela já vem em português e específica ("E-mail ou senha inválidos.",
 * "Apenas administradores podem alterar o catálogo."). Sem corpo JSON ou
 * sem rede, cai numa mensagem genérica sem detalhe técnico.
 */
async function request(path, { method = 'GET', token, body } = {}) {
  // Timeout de 12s (igual ao catálogo público): sem ele, login/salvar
  // ficavam em "Aguarde.../Salvando..." para sempre se a API pendurasse.
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    throw new ApiError(
      error?.name === 'AbortError'
        ? 'A API demorou demais para responder. Tente novamente.'
        : 'Não foi possível falar com a API agora. Tente novamente.',
      0,
    )
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(
      data?.message || 'A API recusou a solicitação. Tente novamente.',
      response.status,
    )
  }
  return data
}

/**
 * Guarda a sessão só na aba (sessionStorage): fechar a aba encerra o
 * login, o que combina com uma área administrativa aberta num computador
 * compartilhado. A senha nunca é guardada, só o token e o perfil público.
 */
export function saveSession(session) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Sem armazenamento, a sessão vive só até recarregar a página.
  }
}

export function clearSession() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Nada a limpar se o armazenamento estiver indisponível.
  }
}

/** Restaura a sessão da aba, descartando token vencido ou corrompido. */
export function loadSession() {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || 'null')
    if (saved?.token && saved?.user && isTokenUsable(saved.token)) return saved
  } catch {
    // Conteúdo inválido é tratado como "sem sessão".
  }
  clearSession()
  return null
}

/** Busca o perfil público da própria conta (GET /v1/user/:id autenticado). */
async function fetchProfile(token) {
  const payload = decodeTokenPayload(token)
  if (!payload?.sub) throw new ApiError('Sessão inválida. Entre novamente.', 401)
  return request(`/v1/user/${payload.sub}`, { token })
}

/**
 * Login: troca e-mail e senha pelo JWT e já busca o perfil para a
 * interface mostrar o nome de quem entrou.
 */
export async function login(email, password) {
  const { token } = await request('/v1/user/token', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
  })
  const user = await fetchProfile(token)
  return { token, user }
}

/**
 * Cadastro seguido de login automático: a API cria a conta (201) mas não
 * devolve token, então o login logo depois evita pedir a senha de novo.
 */
export async function register({ firstname, surname, email, password, confirmPassword }) {
  await request('/v1/user', {
    method: 'POST',
    body: {
      firstname: firstname.trim(),
      surname: surname.trim(),
      email: email.trim().toLowerCase(),
      password,
      confirmPassword,
    },
  })
  try {
    return await login(email, password)
  } catch (error) {
    // A conta foi criada; só o login automático falhou (ex.: limite de
    // tentativas). Dizer isso evita a pessoa cadastrar de novo e ouvir
    // "e-mail já existe" sem entender.
    throw new ApiError(
      'Sua conta foi criada, mas o login automático falhou. Entre com seu e-mail e senha.',
      error.status || 0,
    )
  }
}

/**
 * Catálogo bruto para a área admin (sem a tradução de exibição da vitrine):
 * a edição precisa dos campos como a API guarda — preço cheio, desconto,
 * estoque, habilitado e ids de categoria.
 */
export async function fetchAdminCatalog(token) {
  // Lista admin inclui produtos ocultos (GET /v1/product/admin): pela busca
  // pública, produto desabilitado sumia da tela sem volta. Conta comum
  // recebe 403 nessa lista; nesse caso cai para a pública e marca
  // restricted, para a tela explicar em vez de mostrar lista vazia.
  // Todas as páginas são coletadas (100 por página): sem isso, o produto
  // 101 em diante sumia do admin em silêncio.
  const categories = await coletarTodasAsPaginas(
    (pagina) => request(`/v1/category/search?limit=100&page=${pagina}`),
  )
  let products
  let restricted = false
  try {
    products = await coletarTodasAsPaginas(
      (pagina) => request(`/v1/product/admin?limit=100&page=${pagina}`, { token }),
    )
  } catch (error) {
    if (error.status !== 403 && error.status !== 404) throw error
    restricted = true
    products = await coletarTodasAsPaginas(
      (pagina) => request(`/v1/product/search?limit=100&page=${pagina}`),
    )
  }
  return { categories, products, restricted }
}

export function createProduct(token, product) {
  return request('/v1/product', { method: 'POST', token, body: product })
}

export function updateProduct(token, id, product) {
  return request(`/v1/product/${id}`, { method: 'PUT', token, body: product })
}

export function deleteProduct(token, id) {
  return request(`/v1/product/${id}`, { method: 'DELETE', token })
}

export function createCategory(token, category) {
  return request('/v1/category', { method: 'POST', token, body: category })
}

export function updateCategory(token, id, category) {
  return request(`/v1/category/${id}`, { method: 'PUT', token, body: category })
}

export function deleteCategory(token, id) {
  return request(`/v1/category/${id}`, { method: 'DELETE', token })
}
