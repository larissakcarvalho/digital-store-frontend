/**
 * Testes da coleta paginada (node:test, sem rede): a vitrine e o admin
 * não podem truncar o catálogo nos primeiros 100 itens.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { coletarTodasAsPaginas } from '../src/services/paginacao.js'

describe('coletarTodasAsPaginas', () => {
  it('segue as páginas até o total (produto 101 não some)', async () => {
    const paginas = {
      1: { data: Array.from({ length: 100 }, (_, i) => ({ id: i + 1 })), total: 150 },
      2: { data: Array.from({ length: 50 }, (_, i) => ({ id: 101 + i })), total: 150 },
    }
    const itens = await coletarTodasAsPaginas(async (pagina) => paginas[pagina])
    assert.equal(itens.length, 150)
    assert.equal(itens[149].id, 150)
  })

  it('para na página incompleta quando a API não informa total', async () => {
    let chamadas = 0
    const itens = await coletarTodasAsPaginas(async () => {
      chamadas += 1
      return { data: [{ id: chamadas }] }
    })
    assert.equal(itens.length, 1)
    assert.equal(chamadas, 1)
  })

  it('não duplica id repetido entre páginas e respeita o teto', async () => {
    const itens = await coletarTodasAsPaginas(
      async () => ({ data: [{ id: 1 }, { id: 2 }], total: 9999 }),
      { tamanhoPagina: 2, maxPaginas: 3 },
    )
    assert.deepEqual(itens.map((item) => item.id), [1, 2])
  })
})
