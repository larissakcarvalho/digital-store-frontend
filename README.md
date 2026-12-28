![Digital Store — loja virtual responsiva](docs/banner.svg)

Loja virtual demonstrativa desenvolvida com React e Vite, com layout adaptável para computadores e dispositivos móveis.

![Página de produtos da Digital Store, com o catálogo carregado da API](docs/screenshot.svg)

*Página de produtos: o catálogo vem da API conectada ao banco (modelo demonstrativo para portfólio).*

## Links do projeto

- **Aplicação publicada:** [frontend-projeto-scne.vercel.app](https://frontend-projeto-scne.vercel.app)
- **API publicada:** [backend-store-projeto.vercel.app](https://backend-store-projeto.vercel.app) ([código da API](https://github.com/larissakcarvalho/digital-store-api) · [documentação](https://backend-store-projeto.vercel.app/api-docs))
- **Repositório:** [larissakcarvalho/digital-store-frontend](https://github.com/larissakcarvalho/digital-store-frontend)
- **Documentação-base:** [projeto-digital-store](https://github.com/digitalcollegebr/projeto-digital-store)
- **Referência visual:** [Figma — Drip Store](https://www.figma.com/design/cfb4F7ZXMFQmvmTn3PKI4z/DRIP-STORE---DIGITAL-COLLEGE?node-id=22-30)

## Requisitos

- Node.js 20.19 ou superior, ou Node.js 22.12 ou superior
- npm

## Como instalar e executar

1. Clone o repositório e acesse a pasta do projeto:

   ```bash
   git clone https://github.com/larissakcarvalho/digital-store-frontend.git
   cd digital-store-frontend
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

4. Abra no navegador o endereço informado pelo Vite, normalmente `http://localhost:5173`.

## Páginas e funcionalidades

- **Início (`/`):** carrossel, atalhos de categoria, coleções, produtos em destaque, benefícios e formulário de novidades.
- **Produtos (`/products` ou `/produtos`):** catálogo, busca por `?filter=`, filtros por categoria e faixa de preço e ordenação.
- **Detalhes do produto (`/product/:id` ou `/produto/:id`):** galeria, seleção de tamanho e cor, quantidade e botão de compra.
- **Sacola:** itens adicionados, alteração de quantidades e subtotal.
- **Navegação adaptável:** menu, busca e filtros em painéis móveis.
- **Conta (`/login` e `/cadastro`):** cadastro e login reais na API, com sessão guardada só na aba do navegador.
- **Área administrativa (`/admin`):** criar, editar e excluir produtos e categorias do catálogo. Só salva quem a API reconhece como administrador (e-mail em `ADMIN_EMAILS` no servidor); conta comum recebe o aviso de acesso negado.

## Integração com API

O catálogo consulta a API própria em `https://backend-store-projeto.vercel.app`:

- `GET /v1/product/search?limit=100` carrega os produtos habilitados (teto de paginação da API).
- `GET /v1/category/search?limit=100` carrega as categorias.

O adaptador em `src/services/productApi.js` converte a resposta do backend para o formato usado pelos componentes da loja: as categorias são resolvidas pelos IDs; `price` e `price_with_discount` alimentam os preços atual e original; as imagens e opções são extraídas das associações de produto. Caminhos de imagem servidos pelo backend em `/media/` são convertidos em URLs absolutas. Busca por texto, categoria, preço e ordenação são aplicadas no cliente aos dados carregados.

Em desenvolvimento, o Vite encaminha `/api` para a API publicada para evitar bloqueios de CORS. Para apontar a aplicação a outro ambiente, defina `VITE_API_URL` antes de iniciar ou compilar o Vite (por exemplo, `http://localhost:3000`). Sem essa configuração, a compilação de produção utiliza `https://backend-store-projeto.vercel.app`.

Se a API estiver indisponível, a loja informa o problema e continua com os produtos locais de demonstração de `src/data/products.js`, oferecendo uma opção para tentar novamente. Imagens remotas e fontes tipográficas também dependem de conexão com a internet. A vitrine lê o catálogo; a escrita acontece só na área administrativa autenticada. Pedidos não são realizados.

A autenticação é real (JWT da API) e a área administrativa altera o catálogo publicado quando a conta é administradora. Pagamento e pedidos continuam demonstrativos: a sacola não gera compra.

### Publicação e validação da integração

A integração foi publicada na branch `main` em 6 de novembro de 2026 no commit [`d13cade`](https://github.com/larissakcarvalho/digital-store-frontend/commit/d13cade863bf4066a2b601e4aea44f70b2d5acf3). A compilação e o lint foram executados localmente, e o site publicado foi verificado carregando os oito produtos do catálogo do backend, inclusive a página de detalhes de um produto. O catálogo de demonstração continua disponível como fallback quando a API não responde.

## Estrutura do código

- `src/components/`: componentes compartilhados, como cabeçalho, logo, galeria, filtros e cartões de produtos.
- `src/pages/`: páginas da loja e o layout comum entre elas.
- `src/data/`: dados locais e funções auxiliares do catálogo.
- `src/services/`: integração com APIs externas e adaptação dos dados recebidos.
- `public/` e `src/assets/`: ícones e imagens utilizados pela aplicação.

## Backend

A API REST com Express, MySQL, Sequelize, migrations, autenticação JWT e documentação Swagger fica no repositório [larissakcarvalho/digital-store-api](https://github.com/larissakcarvalho/digital-store-api), publicada em [backend-store-projeto.vercel.app](https://backend-store-projeto.vercel.app) ([documentação](https://backend-store-projeto.vercel.app/api-docs)). O frontend usa os endpoints públicos de leitura da API e continua executável sem ela graças ao catálogo local de demonstração.

## Verificações

Execute o analisador estático e a compilação de produção:

```bash
npm run lint
npm run build
```

Para visualizar localmente a compilação gerada:

```bash
npm run preview
```

## Autora

**Larissa Carvalho** — desenvolvedora full-stack (React, Node.js e APIs REST), de Jaguaruana/CE.

Este repositório é um fork do projeto-base [projeto-digital-store](https://github.com/digitalcollegebr/projeto-digital-store), da **Digital College**, com referência visual do [Figma — Drip Store](https://www.figma.com/design/cfb4F7ZXMFQmvmTn3PKI4z/DRIP-STORE---DIGITAL-COLLEGE?node-id=22-30). A base e a referência visual são da Digital College; a assinatura da autora cobre a implementação dela neste fork.

O que a Larissa construiu nesta implementação:

- A loja em React e Vite: início, catálogo com busca/filtros/ordenação, detalhes do produto e sacola, com navegação adaptável para computador e celular.
- A integração de leitura com a API própria ([digital-store-api](https://github.com/larissakcarvalho/digital-store-api)), incluindo o adaptador que converte a resposta do backend para os componentes da loja e o catálogo local de demonstração como fallback quando a API não responde.
- A publicação na Vercel ([frontend-projeto-scne.vercel.app](https://frontend-projeto-scne.vercel.app)) e a documentação deste README.

Cadastro, login e compra são demonstrativos, para portfólio: não há autenticação nem pagamento reais.

## Contato

- **GitHub:** [github.com/larissakcarvalho](https://github.com/larissakcarvalho)
- **LinkedIn:** [linkedin.com/in/larissa-carvalho-b77b4a1a2](https://www.linkedin.com/in/larissa-carvalho-b77b4a1a2)
- **Instagram:** [@dev.larissakcarvalho](https://www.instagram.com/dev.larissakcarvalho)
- **E-mail:** [larissak.decarvalho@gmail.com](mailto:larissak.decarvalho@gmail.com)
- **Portfólio:** [site-portfolio-pessoal](https://muse.ai/s/site-portfolio-pessoal-xmxe6xwxaxixg8emxo/tltco81BxSHwxtWLnH7hP29PLrcnF0A7_-RHNXl0rl8)
- **Loja no ar:** [frontend-projeto-scne.vercel.app](https://frontend-projeto-scne.vercel.app)

## Licença

Este repositório **não tem arquivo de licença**, e o projeto-base da Digital College ([projeto-digital-store](https://github.com/digitalcollegebr/projeto-digital-store)) também não publica uma licença. Sem uma licença no projeto-base, não há concessão para relicenciar o código-base ou o design de referência em nome da autora — por isso nenhum `LICENSE` (MIT ou outro) foi adicionado aqui.

A assinatura © 2026 Larissa Carvalho cobre a implementação dela neste fork (o código e a documentação que ela escreveu). O uso, a cópia ou a redistribuição do projeto por terceiros dependem de autorização dos respectivos detentores de direitos, incluindo a Digital College quanto ao projeto-base e à referência visual. Este é um projeto demonstrativo de portfólio e estudo.
