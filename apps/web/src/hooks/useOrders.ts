import { useQuery } from '@tanstack/react-query'
import { getOrdersForUser } from '../api/orders'
import { useAuth } from './useAuth'

/** The signed-in customer's own orders, newest first. */
export function useMyOrders() {
  const { user, token } = useAuth()
  return useQuery({
    queryKey: ['orders', user?.orderUserId],
    queryFn: async () => (await getOrdersForUser(user!.orderUserId!, token)).sort((a, b) => b.id - a.id),
    enabled: user?.orderUserId != null,
    staleTime: 5_000,
  })
}
