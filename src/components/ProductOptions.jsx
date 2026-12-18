/**
 * Seletor de opções do produto (tamanhos em quadrados, cores em círculos).
 *
 * Um único componente cobre os dois casos mudando shape/type, como prevê o
 * projeto-base. Cada opção é um botão com aria-pressed (estado selecionado
 * para leitores de tela) e, nas cores, aria-label com o nome da cor, já que
 * o botão em si é só uma amostra colorida. O erro de validação é ligado aos
 * botões via aria-describedby e anunciado com role="alert".
 */
import { colorName } from '../data/products'

export default function ProductOptions({
  title,
  options,
  value,
  onChange,
  shape = 'square',
  type = 'text',
  radius = '3px',
  error,
  describedBy,
  action,
}) {
  const optionClassName = shape === 'circle' ? 'color-options' : 'size-options'

  return (
    <div className={`size-selector${shape === 'circle' ? ' color-selector' : ''}`}>
      <div className="size-title">
        <strong>{title}</strong>
        {shape === 'circle' && <span>{colorName(value)}</span>}
        {action}
      </div>
      <div className={optionClassName} role="group" aria-label={title}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={value === option ? 'selected' : ''}
            style={{
              ...(type === 'color' ? { backgroundColor: option } : {}),
              ...(shape === 'square' ? { borderRadius: radius } : {}),
            }}
            aria-label={type === 'color' ? `${title}: ${colorName(option)}` : undefined}
            aria-pressed={value === option}
            aria-describedby={error ? describedBy : undefined}
            onClick={() => onChange(option)}
          >
            {type === 'text' ? option : null}
          </button>
        ))}
      </div>
      {error && <p id={describedBy} className="field-error" role="alert">{error}</p>}
    </div>
  )
}
