/**
 * Configuração do Vite (build e servidor de desenvolvimento).
 *
 * O proxy abaixo existe para o desenvolvimento local: o frontend chama
 * caminhos relativos "/api/..." e o Vite os repassa para a API publicada na
 * Vercel, removendo o prefixo "/api" (a API expõe rotas como /v1/product,
 * sem esse prefixo). Isso evita configurar CORS só para desenvolver e mantém
 * o mesmo caminho relativo usado em src/services/productApi.js. Em produção
 * o proxy não existe: o build chama a URL pública da API diretamente.
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://backend-store-projeto.vercel.app',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
