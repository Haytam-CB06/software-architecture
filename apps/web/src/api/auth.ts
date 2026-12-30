import { apiClient as axios } from './client'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: string
  orderUserId?: number
  wishlistProductIds?: number[]
}

/** /login answers with "id", /me with MongoDB's own "_id". */
const toUser = (data: AuthUser & { _id?: string }): AuthUser => ({ ...data, id: data.id ?? data._id })

export async function registerRequest(data: { name: string; email: string; password: string }) {
  await axios.post(`/api/auth/register`, data, {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function loginRequest(data: { email: string; password: string }) {
  const res = await axios.post(`/api/auth/login`, data, {
    headers: { 'Content-Type': 'application/json' },
  })
  return res.data as { token: string; user: AuthUser }
}

export async function fetchMeRequest(token: string) {
  const res = await axios.get(`/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return toUser(res.data)
}

export async function updateProfileRequest(
  token: string,
  data: { name?: string; email?: string }
): Promise<AuthUser> {
  const res = await axios.patch(`/api/auth/me`, data, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  })
  return toUser(res.data)
}
