/**
 * Página de acesso: entrar (/login) ou criar conta (/cadastro).
 *
 * O formulário conversa direto com a API (ver services/authApi.js). Criar
 * conta é público, mas não dá poder nenhum na loja: editar o catálogo
 * continua restrito a quem a API reconhece como administrador. Depois de
 * entrar, a pessoa volta para onde estava tentando ir (parâmetro
 * ?voltar=) ou para a área administrativa.
 */
import { useState } from 'react'
import { login, register } from '../services/authApi'

export default function AuthPage({ mode, navigate, onAuthenticated, returnTo }) {
  const isRegister = mode === 'register'
  const [fields, setFields] = useState({
    firstname: '',
    surname: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (event) => {
    setFields((current) => ({ ...current, [field]: event.target.value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    // Conferência rápida no cliente só para responder na hora; a API
    // valida tudo de novo e é ela quem manda.
    if (isRegister && fields.password !== fields.confirmPassword) {
      setError('As senhas não conferem.')
      return
    }
    setSubmitting(true)
    try {
      const session = isRegister
        ? await register(fields)
        : await login(fields.email, fields.password)
      onAuthenticated(session)
      navigate(null, returnTo || '/admin')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">MINHA CONTA</span>
        <h1>{isRegister ? 'Criar sua conta' : 'Entrar na Digital Store'}</h1>
        <p className="auth-intro">
          {isRegister
            ? 'Crie a conta com o e-mail que administra a loja para editar o catálogo.'
            : 'Entre com o e-mail que administra a loja para editar o catálogo.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <div className="form-row">
              <label>
                Nome
                <input
                  autoComplete="given-name"
                  required
                  value={fields.firstname}
                  onChange={update('firstname')}
                />
              </label>
              <label>
                Sobrenome
                <input
                  autoComplete="family-name"
                  required
                  value={fields.surname}
                  onChange={update('surname')}
                />
              </label>
            </div>
          )}
          <label>
            E-mail
            <input
              type="email"
              autoComplete="email"
              required
              value={fields.email}
              onChange={update('email')}
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={isRegister ? 8 : undefined}
              value={fields.password}
              onChange={update('password')}
            />
            {isRegister && <small>Mínimo de 8 caracteres.</small>}
          </label>
          {isRegister && (
            <label>
              Confirmar senha
              <input
                type="password"
                autoComplete="new-password"
                required
                value={fields.confirmPassword}
                onChange={update('confirmPassword')}
              />
            </label>
          )}

          {error && (
            <p className="form-error" role="alert">{error}</p>
          )}

          <button className="button button-primary auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Aguarde...' : isRegister ? 'Criar conta e entrar' : 'Entrar'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? (
            <>
              Já tem conta?{' '}
              <a href="/login" onClick={(event) => navigate(event, '/login')}>Entrar</a>
            </>
          ) : (
            <>
              Ainda não tem conta?{' '}
              <a href="/cadastro" onClick={(event) => navigate(event, '/cadastro')}>Cadastre-se</a>
            </>
          )}
        </p>
      </div>
    </section>
  )
}
