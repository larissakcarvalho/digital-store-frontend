/**
 * Coleta todas as páginas de uma listagem paginada da API.
 *
 * A API limita cada página a 100 itens (teto de paginação). Antes, a
 * vitrine e o admin pediam só a primeira página: o produto 101 sumia da
 * loja e do admin sem aviso. Aqui buscamos página a página até juntar o
 * `total` que a API informa (ou até uma página vir incompleta, quando a
 * API não informa total).
 *
 * `buscarPagina(pagina)` devolve o corpo da resposta ({ data, total }).
 * O teto de páginas é uma trava de segurança: se a API responder total
 * absurdo ou repetir páginas, paramos em vez de baixar sem fim — com
 * 100 por página, 50 páginas são 5.000 itens, muito acima do catálogo
 * demonstrativo. Itens repetidos (mesmo id) entram uma vez só, porque o
 * catálogo pode mudar entre uma página e outra.
 */
export async function coletarTodasAsPaginas(buscarPagina, { tamanhoPagina = 100, maxPaginas = 50 } = {}) {
  const itens = []
  const idsVistos = new Set()
  for (let pagina = 1; pagina <= maxPaginas; pagina += 1) {
    const corpo = await buscarPagina(pagina)
    const dados = Array.isArray(corpo?.data) ? corpo.data : []
    for (const item of dados) {
      const id = item?.id
      if (id !== undefined && id !== null) {
        if (idsVistos.has(id)) continue
        idsVistos.add(id)
      }
      itens.push(item)
    }
    const total = Number(corpo?.total)
    if (Number.isFinite(total) && itens.length >= total) break
    if (dados.length < tamanhoPagina) break
  }
  return itens
}
