/**
 * Páginas institucionais e de ajuda (sobre, privacidade, termos etc.).
 *
 * São textos fixos guardados num mapa por caminho: uma única página genérica
 * renderiza qualquer um deles, e institutionalPaths (as chaves do mapa) é o
 * que o App usa para reconhecer essas rotas. Os textos deixam claro que a
 * loja é demonstrativa: nenhuma venda, coleta de dados ou entrega real.
 */
const pages = {
  '/sobre': {
    eyebrow: 'INSTITUCIONAL',
    title: 'Sobre nós',
    paragraphs: [
      'A Digital Store é uma loja de demonstração criada por Larissa Carvalho para praticar desenvolvimento full stack: front-end em React, API REST em Node.js e banco de dados MySQL.',
      'Os produtos, preços e condições exibidos aqui são fictícios e servem apenas para demonstrar o funcionamento da loja. Nenhuma compra real é processada neste site.',
    ],
  },
  '/privacidade': {
    eyebrow: 'INSTITUCIONAL',
    title: 'Política de privacidade',
    paragraphs: [
      'Esta é uma loja de demonstração e não processamos pagamentos. Se você criar conta, nome e e-mail ficam guardados na API do projeto e a senha é salva apenas como hash (nunca em texto puro); não compartilhamos essas informações com terceiros.',
      'No seu navegador ficam: a sacola de compras (localStorage, para não perder os itens ao recarregar) e, enquanto a aba estiver aberta, o token de login e o perfil público da conta (sessionStorage; fechar a aba encerra a sessão). Você pode apagar tudo limpando os dados do navegador.',
    ],
  },
  '/termos': {
    eyebrow: 'INSTITUCIONAL',
    title: 'Termos de uso',
    paragraphs: [
      'Ao navegar pela Digital Store, você está visitando um projeto de demonstração. Produtos, preços, promoções e prazos exibidos são ilustrativos e não representam uma oferta real de venda.',
      'O código do projeto está disponível no GitHub da autora para fins de estudo e portfólio.',
    ],
  },
  '/entrega': {
    eyebrow: 'AJUDA',
    title: 'Entrega e frete',
    paragraphs: [
      'Como esta é uma loja de demonstração, não realizamos entregas reais. As condições de frete exibidas nas páginas de produto (como frete grátis acima de R$ 299) são apenas ilustrativas.',
    ],
  },
  '/trocas': {
    eyebrow: 'AJUDA',
    title: 'Trocas e devoluções',
    paragraphs: [
      'Nenhuma venda real é feita neste site, portanto não há trocas ou devoluções de verdade. Os prazos mencionados nas páginas de produto fazem parte da demonstração da experiência de compra.',
    ],
  },
  '/contato': {
    eyebrow: 'AJUDA',
    title: 'Fale conosco',
    paragraphs: [
      'Quer falar sobre o projeto, sugerir melhorias ou conversar sobre oportunidades? Você encontra a autora no Instagram @dev.larissakcarvalho e no GitHub @larissakcarvalho.',
    ],
  },
}

// Caminhos reconhecidos como institucionais, derivados do mapa acima para
// nunca dessincronizarem da lista de textos existentes.
export const institutionalPaths = Object.keys(pages)

// Título de cada página institucional, derivado do mesmo mapa: o App usa
// isto para o título da aba, então uma página nova já nasce com o título
// certo sem precisar atualizar outra lista em outro arquivo.
export const institutionalTitles = Object.fromEntries(
  Object.entries(pages).map(([path, page]) => [path, page.title]),
)

/**
 * Renderiza o texto institucional do caminho atual.
 * Caminho desconhecido retorna null e o App cai na página não encontrada;
 * a página de contato ganha links externos da autora além do texto.
 */
export default function InstitutionalPage({ path, navigate }) {
  const page = pages[path]
  if (!page) return null
  return (
    <section className="institutional-page section-wrap">
      <span className="eyebrow">{page.eyebrow}</span>
      <h1>{page.title}</h1>
      {page.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {path === '/contato' && (
        <p>
          <a href="https://www.instagram.com/dev.larissakcarvalho" target="_blank" rel="noreferrer">Instagram</a>
          {' · '}
          <a href="https://github.com/larissakcarvalho" target="_blank" rel="noreferrer">GitHub</a>
        </p>
      )}
      <a className="button button-primary" href="/" onClick={(event) => navigate(event, '/')}>
        Voltar para a página inicial
      </a>
    </section>
  )
}
