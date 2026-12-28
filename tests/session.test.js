/**
 * Testes dos utilitários de sessão e formulário (node:test, sem rede).
 * Rodam com `npm test` e cobrem o que a tela depende para não enviar
 * preço/slug errados nem aceitar token vencido como sessão válida.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  compareByRating,
  decodeTokenPayload,
  formatPriceInput,
  isTokenUsable,
  parsePriceInput,
  refreshCartItems,
  safeReturnTo,
  sanitizeCartItems,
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

  it('recusa token sem exp (sessão sem prazo não vale)', () => {
    assert.equal(isTokenUsable(fakeToken({ sub: '1' }), 1000), false)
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

describe('safeReturnTo', () => {
  it('aceita caminho interno e recusa outra origem disfarçada', () => {
    assert.equal(safeReturnTo('/admin'), '/admin')
    assert.equal(safeReturnTo('/produtos?categoria=Tenis'), '/produtos?categoria=Tenis')
    assert.equal(safeReturnTo('//outro-site.example'), '')
    assert.equal(safeReturnTo('/\\outro-site.example'), '')
    assert.equal(safeReturnTo('https://outro-site.example'), '')
    assert.equal(safeReturnTo(null), '')
  })
})

describe('sacola restaurada', () => {
  it('descarta item corrompido/adulterado e mantém o válido', () => {
    const items = sanitizeCartItems([
      { key: 'a', product: { id: '1', name: 'Tênis', price: 100, image: '/x.jpg' }, quantity: 2 },
      { key: 'b', product: { id: '2', name: { mal: true }, price: 'caro', image: '' }, quantity: 1 },
      { key: 'c', product: { id: '3', name: 'Meia', price: 10, image: '' }, quantity: 9999 },
      'lixo',
    ])
    assert.equal(items.length, 1)
    assert.equal(items[0].quantity, 2)
  })

  it('atualiza preço congelado a partir do catálogo atual', () => {
    const items = [{ key: 'a', product: { id: '1', name: 'Tênis', price: 100, image: '/x.jpg' }, quantity: 1 }]
    const refreshed = refreshCartItems(items, [{ id: '1', name: 'Tênis', price: 80, image: '/x.jpg' }])
    assert.equal(refreshed[0].product.price, 80)
    assert.equal(refreshCartItems(items, []), items)
  })
})

describe('compareByRating', () => {
  it('produto sem avaliação (API) vai para o fim', () => {
    const sorted = [{ rating: null }, { rating: 4.5 }, { rating: 3 }].sort(compareByRating)
    assert.deepEqual(sorted.map((item) => item.rating), [4.5, 3, null])
  })
})
