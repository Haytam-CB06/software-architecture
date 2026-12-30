import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { errorText } from '../../api/client'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'

export function Details() {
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
      <Title>Your details</Title>
      <h1>Your details</h1>
      <form className="form sign-in" onSubmit={submit} onChange={() => save.reset()}>
        <label>
          Name
          <input required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Email
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        {save.error && (
          <p className="problem" role="alert">
            {errorText(save.error)}
          </p>
        )}
        {save.isSuccess && <p role="status">Saved.</p>}
        <button type="submit" className="button" disabled={save.isPending}>
          Save
        </button>
      </form>
    </>
  )
}
