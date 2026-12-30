import axios from 'axios'

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

// Empty by default for same-origin requests. Vite proxies /api during local
// development; production may configure a separate API gateway origin.
export const API_BASE = configuredBaseUrl ? configuredBaseUrl.replace(/\/$/, '') : ''

export const apiClient = axios.create({ baseURL: API_BASE })
