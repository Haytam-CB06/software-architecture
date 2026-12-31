import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Problem } from '../../components/Problem'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'

export function Details() {
  const { t } = useLang()
  const { user, updateProfile } = useAuth()
  const [name, setName] = useState(user!.name)
  const [email, setEmail] = useState(user!.email)
  const save = useMutation({ mutationFn: () => updateProfile({ name, email }) })

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }
  return (
    <>
      <Title>{t.account.detailsTitle}</Title>
      <h1>{t.account.detailsTitle}</h1>
      <form className="panel form account__form" onSubmit={submit} onChange={() => save.reset()}>
        <label>
          {t.common.name}
          <input required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          {t.common.email}
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <Problem error={save.error} />
        {save.isSuccess && <p role="status">{t.account.detailsSaved}</p>}
        <button type="submit" className="button" disabled={save.isPending}>
          {t.common.save}
        </button>
      </form>
    </>
  )
}
