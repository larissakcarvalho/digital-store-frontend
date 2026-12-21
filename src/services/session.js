/**
 * Utilitários puros de sessão e de formulário da área administrativa.
 *
 * Ficam separados das chamadas de rede para poderem ser testados sem
 * navegador nem API (ver tests/session.test.js). Nada aqui decide quem é
 * administrador: essa conferência é sempre da API, a cada escrita, a
 * partir da lista ADMIN_EMAILS configurada no servidor.
 */

/**
 * Lê o conteúdo (payload) de um JWT sem validar a assinatura.
 *
 * A leitura serve só para a interface saber quem entrou (sub) e quando a
 * sessão expira (exp). Quem valida de verdade é a API em toda requisição
 * autenticada; um token adulterado aqui só rende 401 lá.
 */
export function decodeTokenPayload(token) {
  if (typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

/**
 * Diz se o token ainda pode ser usado, com uma folga de 30 segundos para a
 * sessão não cair no meio de um salvamento por diferença de relógio.
 */
export function isTokenUsable(token, nowSeconds = Math.floor(Date.now() / 1000)) {
  const payload = decodeTokenPayload(token)
  if (!payload?.sub) return false
  if (typeof payload.exp !== 'number') return true
  return payload.exp > nowSeconds + 30
}

/**
 * Gera o slug do produto a partir do nome, no formato que a API espera:
 * minúsculas, sem acento e com hífens no lugar de espaços e símbolos.
 */
export function slugify(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180)
}

/**
 * Converte o preço digitado ("199,90", "199.90" ou "1.299,90") em número.
 * Retorna null para texto que não é um valor válido, para o formulário
 * avisar em vez de enviar lixo para a API.
 */
export function parsePriceInput(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null
  const text = String(value || '').trim().replace(/\s/g, '')
  if (!text) return null
  const normalized = text.includes(',')
    ? text.replace(/\./g, '').replace(',', '.')
    : text
  const number = Number(normalized)
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : null
}

/** Formata número para o campo de preço, com vírgula decimal. */
export function formatPriceInput(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return ''
  return number.toFixed(2).replace('.', ',')
}
