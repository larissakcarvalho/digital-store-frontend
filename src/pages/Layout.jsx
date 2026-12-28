/**
 * Estrutura comum de todas as páginas: cabeçalho, conteúdo, rodapé e avisos.
 *
 * Recebe header/footer já montados pelo App porque eles dependem de muito
 * estado compartilhado (busca, sacola, navegação); o Layout só posiciona.
 * O toast (notice) e a camada que fecha a sacola ao clicar fora
 * (popover-dismiss) vivem aqui para ficarem acima de qualquer página.
 */
export default function Layout({ header, children, footer, notice, overlayOpen, onDismissOverlay }) {
  return (
    <div className="store">
      {/* Atalho para teclado/leitor de tela pular direto ao conteúdo. */}
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      {header}
      <main id="conteudo" tabIndex={-1}>{children}</main>
      {footer}
      {notice && <div className="toast" role="status">{notice}</div>}
      {overlayOpen && (
        <button
          type="button"
          className="popover-dismiss"
          aria-label="Fechar sacola"
          onClick={onDismissOverlay}
        />
      )}
    </div>
  )
}
