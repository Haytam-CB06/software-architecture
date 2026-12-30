import axios, { isAxiosError } from 'axios'

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

// Empty by default for same-origin requests. Vite proxies /api during local
// development; production may configure a separate API gateway origin.
export const API_BASE = configuredBaseUrl ? configuredBaseUrl.replace(/\/$/, '') : ''

export const apiClient = axios.create({ baseURL: API_BASE })

/** The reason the server gave, or a plain sentence when there was no answer. */
export function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data
    const reason = data?.message ?? data?.detail?.message ?? data?.detail
    if (typeof reason === 'string') return reason
    if (!error.response) return 'The shop is not answering. Check your connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}
