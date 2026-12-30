import { apiClient as axios } from './client'

export async function getWishlist(token: string): Promise<number[]> {
  const res = await axios.get<{ wishlistProductIds: number[] }>(`/api/auth/wishlist`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return Array.isArray(res.data?.wishlistProductIds) ? res.data.wishlistProductIds : []
}

export async function addWishlistItem(token: string, productId: number): Promise<number[]> {
  const res = await axios.post<{ wishlistProductIds: number[] }>(
    `/api/auth/wishlist/${productId}`,
    undefined,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return Array.isArray(res.data?.wishlistProductIds) ? res.data.wishlistProductIds : []
}

export async function removeWishlistItem(token: string, productId: number): Promise<number[]> {
  const res = await axios.delete<{ wishlistProductIds: number[] }>(`/api/auth/wishlist/${productId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return Array.isArray(res.data?.wishlistProductIds) ? res.data.wishlistProductIds : []
}

