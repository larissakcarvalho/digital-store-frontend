/**
 * Seção de conteúdo com título padronizado (eyebrow, título e link opcional).
 *
 * Padroniza o cabeçalho das seções da home e do catálogo para o ritmo visual
 * ser o mesmo em toda a loja; o conteúdo em si vem como children. O link do
 * canto ("Ver todos") navega pela SPA quando navigate é fornecido.
 */
import Icon from './Icon.jsx'

export default function Section({
  title,
  titleAlign = 'left',
  eyebrow,
  link,
  navigate,
  className = '',
  headingContent,
  children,
}) {
  const sectionClassName = ['section-wrap', className].filter(Boolean).join(' ')
  const headingClassName = `section-heading${titleAlign === 'center' ? ' category-heading' : ''}`

  return (
    <section className={sectionClassName}>
      <div className={headingClassName}>
        <div>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h2>{title}</h2>
          {headingContent}
        </div>
        {link && (
          <a
            className="text-link"
            href={link.href}
            onClick={navigate ? (event) => navigate(event, link.href) : undefined}
          >
            {link.text} <Icon name="arrow" size={17} />
          </a>
        )}
      </div>
      {children}
    </section>
  )
}
