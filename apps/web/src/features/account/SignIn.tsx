import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Problem } from '../../components/Problem'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import './account.css'

const MIN_PASSWORD = 8

export function SignIn({ register = false }: { register?: boolean }) {
  const { t } = useLang()
  const auth = useAuth()
  const [address] = useSearchParams()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const send = useMutation({
    mutationFn: () =>
      register ? auth.register(form.name.trim(), form.email, form.password) : auth.login(form.email, form.password),
  })

  // Only addresses of this website: "//other-site.com" would leave it.
  const wanted = address.get('next') ?? ''
  const next = /^\/(?!\/)/.test(wanted) ? wanted : '/account/orders'
  if (auth.user) return <Navigate to={next} replace />
  if (auth.loading) return <Status />

  const field = (name: keyof typeof form) => ({
    name,
    required: true,
    value: form[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    send.mutate()
  }
  const other = `${register ? '/sign-in' : '/register'}${wanted ? `?next=${encodeURIComponent(wanted)}` : ''}`

  const title = register ? t.signIn.registerTitle : t.signIn.title
  return (
    <section className="page sign-in">
      <Title>{title}</Title>
      <form className="panel form" onSubmit={submit}>
        <h1>{title}</h1>
        {register && (
          <label>
            {t.common.name}
            <input {...field('name')} autoComplete="name" maxLength={80} />
          </label>
        )}
        <label>
          {t.common.email}
          <input {...field('email')} type="email" autoComplete="email" />
        </label>
        <label>
          {t.signIn.password}
          <input
            {...field('password')}
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? MIN_PASSWORD : undefined}
          />
          {register && <span className="hint">{t.signIn.atLeast(MIN_PASSWORD)}</span>}
        </label>
        <Problem error={send.error} />
        <button type="submit" className="button" disabled={send.isPending}>
          {register ? t.signIn.registerSubmit : t.signIn.submit}
        </button>
        <p>
          {register ? t.signIn.have : t.signIn.new}{' '}
          <Link to={other} onClick={() => send.reset()}>
            {register ? t.signIn.title : t.signIn.registerTitle}
          </Link>
        </p>
      </form>
    </section>
  )
}
