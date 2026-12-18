/**
 * Ponto de entrada do React.
 *
 * Monta o componente App dentro de #root (ver index.html). O StrictMode é
 * mantido porque, em desenvolvimento, ele ajuda a revelar efeitos colaterais
 * duplicados e APIs legadas; ele não altera o comportamento em produção.
 * index.css é importado aqui para valer para a aplicação inteira, enquanto
 * App.css (importado em App.jsx) concentra os estilos da loja.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
