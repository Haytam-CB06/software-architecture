import { useQuery } from '@tanstack/react-query'
import { fetchProducts, fetchProductReviews } from '../api/products'

/** Every product. The shop is small, so one request serves the whole home page. */
export function useAllProducts() {
  return useQuery({ queryKey: ['products', 'all'], queryFn: () => fetchProducts({ limit: 100 }) })
}

export function useTopReviews(productId: number) {
  return useQuery({
    queryKey: ['reviews', productId, 'highest'],
    queryFn: () => fetchProductReviews(productId, { sort: 'highest', limit: 2 }),
  })
}
