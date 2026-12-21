/**
 * Testes dos utilitários de sessão e formulário (node:test, sem rede).
 * Rodam com `npm test` e cobrem o que a tela depende para não enviar
 * preço/slug errados nem aceitar token vencido como sessão válida.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  decodeTokenPayload,
  formatPriceInput,
  isTokenUsable,
  parsePriceInput,
  slugify,
} from '../src/services/session.js'

function fakeToken(payload) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'HS256' })}.${encode(payload)}.assinatura`
}

describe('decodeTokenPayload', () => {
  it('lê sub e exp do token', () => {
    const payload = decodeTokenPayload(fakeToken({ sub: '7', exp: 2000000000 }))
    assert.equal(payload.sub, '7')
    assert.equal(payload.exp, 2000000000)
  })

  it('retorna null para token malformado', () => {
    assert.equal(decodeTokenPayload('abc'), null)
    assert.equal(decodeTokenPayload(null), null)
    assert.equal(decodeTokenPayload('a.b.c'), null)
  })
})

describe('isTokenUsable', () => {
  it('aceita token dentro da validade', () => {
    assert.equal(isTokenUsable(fakeToken({ sub: '1', exp: 2000 }), 1000), true)
  })

  it('recusa token vencido ou sem dono', () => {
    assert.equal(isTokenUsable(fakeToken({ sub: '1', exp: 900 }), 1000), false)
    assert.equal(isTokenUsable(fakeToken({ exp: 2000 }), 1000), false)
  })
})

describe('slugify', () => {
  it('remove acento, espaço e símbolo', () => {
    assert.equal(slugify('Tênis Air Max 90!'), 'tenis-air-max-90')
    assert.equal(slugify('  Camiseta  Básica  '), 'camiseta-basica')
  })
})

describe('parsePriceInput', () => {
  it('aceita vírgula e ponto decimal', () => {
    assert.equal(parsePriceInput('199,90'), 199.9)
    assert.equal(parsePriceInput('199.90'), 199.9)
    assert.equal(parsePriceInput('1.299,90'), 1299.9)
  })

  it('recusa texto inválido e negativo', () => {
    assert.equal(parsePriceInput('abc'), null)
    assert.equal(parsePriceInput('-10'), null)
    assert.equal(parsePriceInput(''), null)
  })

  it('formata de volta com vírgula', () => {
    assert.equal(formatPriceInput(199.9), '199,90')
  })
})
