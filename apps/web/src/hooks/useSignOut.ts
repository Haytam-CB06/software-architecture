import { startTransition } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from './useAuth'

export function useSignOut() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  // Both in one step, otherwise the page sends a signed-out visitor to the sign-in page first.
  return () =>
    startTransition(() => {
      navigate('/')
      logout()
    })
}
