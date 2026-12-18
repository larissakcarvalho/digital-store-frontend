/**
 * Coluna de links do rodapé (Institucional, Ajuda).
 * Recebe título e lista {text, link}; sem navigate, os links funcionam como
 * âncoras comuns. O nav com aria-label diferencia as colunas para leitores
 * de tela.
 */
export default function InformationList({ title, informations, navigate }) {
  return (
    <nav className="footer-column" aria-label={title}>
      <strong>{title}</strong>
      {informations.map((information) => (
        <a
          key={information.link}
          href={information.link}
          onClick={navigate ? (event) => navigate(event, information.link) : undefined}
        >
          {information.text}
        </a>
      ))}
    </nav>
  )
}
