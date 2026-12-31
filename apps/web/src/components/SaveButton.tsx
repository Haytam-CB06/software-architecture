import { Heart } from '@phosphor-icons/react'
import { useLocation, useNavigate } from 'react-router'
import type { Product } from '../api/products'
import { useAuth } from '../hooks/useAuth'
import { useLang } from '../hooks/useLang'
import { useSaved } from '../hooks/useSaved'

export function SaveButton({ product }: { product: Product }) {
  const { t } = useLang()
  const { user } = useAuth()
  const { savedIds, toggle, isPending } = useSaved()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const saved = savedIds.includes(product.id)

  return (
    <button
      type="button"
      className="button button--quiet"
      aria-pressed={saved}
      disabled={Boolean(user) && isPending}
      onClick={() => (user ? toggle(product.id) : navigate(`/sign-in?next=${encodeURIComponent(pathname)}`))}
    >
      <Heart weight={saved ? 'fill' : 'regular'} aria-hidden="true" /> {saved ? t.product.saved : t.product.save}
    </button>
  )
}
