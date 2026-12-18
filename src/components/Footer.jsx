/**
 * Rodapé da loja com links institucionais, de ajuda e da autora.
 *
 * As listas de links apontam para as páginas institucionais (ver
 * InstitutionalPage) e navegam pela SPA; os links sociais e de portfólio são
 * externos e abrem em nova aba. A assinatura registra a autora do fork sem
 * apagar a referência à loja/projeto-base.
 */
import instagramIcon from '../../assets/instagram.svg'
import InformationList from './InformationList.jsx'
import Logo from './Logo.jsx'

// Ano corrente calculado na carga para o © não ficar desatualizado.
const currentYear = new Date().getFullYear()

const institutionalInformation = [
  { text: 'Sobre nós', link: '/sobre' },
  { text: 'Política de privacidade', link: '/privacidade' },
  { text: 'Termos de uso', link: '/termos' },
]

const helpInformation = [
  { text: 'Entrega e frete', link: '/entrega' },
  { text: 'Trocas e devoluções', link: '/trocas' },
  { text: 'Fale conosco', link: '/contato' },
]

export default function Footer({ navigate }) {
  return (
    <footer className="site-footer">
      <div className="footer-main section-wrap">
        <div className="footer-brand">
          <Logo variant="footer" navigate={navigate} />
          <p>O seu próximo passo começa com escolhas que têm a sua cara.</p>
          <div className="social-links">
            <a href="https://www.instagram.com/dev.larissakcarvalho" target="_blank" rel="noreferrer" aria-label="Instagram da desenvolvedora"><img src={instagramIcon} alt="" /></a>
            <a href="https://github.com/larissakcarvalho" target="_blank" rel="noreferrer" aria-label="GitHub da desenvolvedora">GitHub</a>
          </div>
        </div>
        <InformationList title="Institucional" informations={institutionalInformation} navigate={navigate} />
        <InformationList title="Ajuda" informations={helpInformation} navigate={navigate} />
        <div className="footer-column footer-contact"><strong>Fale com a gente</strong><span>Seg a sex, das 9h às 18h</span><a href="mailto:oi@digitalstore.com.br">oi@digitalstore.com.br</a><span>(11) 4002-8922</span></div>
      </div>
      <div className="footer-bottom">
        <span>© {currentYear} Digital Store. Todos os direitos reservados. · © 2026 Larissa Carvalho</span>
        <span>
          <a href="https://www.linkedin.com/in/larissa-carvalho-b77b4a1a2" target="_blank" rel="noreferrer">LinkedIn</a>
          {' · '}
          <a href="https://muse.ai/s/site-portfolio-pessoal-xmxe6xwxaxixg8emxo/tltco81BxSHwxtWLnH7hP29PLrcnF0A7_-RHNXl0rl8" target="_blank" rel="noreferrer">Portfólio</a>
          {' · Feito para acompanhar você.'}
        </span>
      </div>
    </footer>
  )
}