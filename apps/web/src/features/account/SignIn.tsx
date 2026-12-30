import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { errorText } from '../../api/client'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import './account.css'

const MIN_PASSWORD = 8

export function SignIn({ register = false }: { register?: boolean }) {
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

  return (
    <section className="page page--short">
      <Title>{register ? 'New account' : 'Sign in'}</Title>
      <h1>{register ? 'Make an account' : 'Sign in'}</h1>
      <form className="form sign-in" onSubmit={submit}>
        {register && (
          <label>
            Name
            <input {...field('name')} autoComplete="name" maxLength={80} />
          </label>
        )}
        <label>
          Email
          <input {...field('email')} type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            {...field('password')}
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? MIN_PASSWORD : undefined}
          />
          {register && <span className="hint">At least {MIN_PASSWORD} characters</span>}
        </label>
        {send.error && (
          <p className="problem" role="alert">
            {errorText(send.error)}
          </p>
        )}
        <button type="submit" className="button" disabled={send.isPending}>
          {register ? 'Make account' : 'Sign in'}
        </button>
      </form>
      <p>
        {register ? 'Already have an account?' : 'New here?'}{' '}
        <Link to={other} onClick={() => send.reset()}>
          {register ? 'Sign in' : 'Make an account'}
        </Link>
      </p>
    </section>
  )
}
