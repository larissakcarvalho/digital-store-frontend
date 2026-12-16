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
