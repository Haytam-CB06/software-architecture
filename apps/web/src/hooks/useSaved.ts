import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addWishlistItem, getWishlist, removeWishlistItem } from '../api/wishlist'
import { useAuth } from './useAuth'

/** The products a signed-in customer saved. They are stored with the account. */
export function useSaved() {
  const { user, token } = useAuth()
  const queries = useQueryClient()
  const key = ['saved', user?.id]
  const { data: savedIds = [], isPending } = useQuery({
    queryKey: key,
    queryFn: () => getWishlist(token!),
    enabled: Boolean(user && token),
  })
  const { mutate: toggle } = useMutation({
    mutationFn: (id: number) => (savedIds.includes(id) ? removeWishlistItem(token!, id) : addWishlistItem(token!, id)),
    onSuccess: (ids) => queries.setQueryData(key, ids),
  })
  return { savedIds, toggle, isPending }
}
