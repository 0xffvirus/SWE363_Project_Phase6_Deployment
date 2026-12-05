/*
  The one way the front-end talks to the back-end (server/, see server/README.md).

    const listing = await api.get(`/listings/${id}`)
    await api.post('/applications', { listingId, answers })
    api.get('/listings', { q: 'react', page: 2 })   -> /api/listings?q=react&page=2

  Errors throw ApiError { status, message, details: [{ field, message }] }.
  In development Vite forwards /api to localhost:5000 (vite.config.js); in production
  the server serves this app itself, so the same relative URL works. VITE_API_URL
  overrides it when the API lives on another domain.
*/
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`
const TOKEN_KEY = 'internconnect-token'

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage blocked - the session just won't survive a refresh
  }
}

// AuthProvider registers this so a 401 anywhere logs the user out
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

export function apiUrl(path, query) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    for (const v of [value].flat()) params.append(key, v)
  }
  const qs = params.toString()
  return `${BASE}${path}${qs ? `?${qs}` : ''}`
}

async function request(method, path, { body, query, signal, raw = false } = {}) {
  const token = getToken()
  const res = await fetch(apiUrl(path, query), {
    method,
    signal,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch((err) => {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  })

  if (res.ok && raw) return res
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (res.ok) return data

  if (res.status === 401 && token) onUnauthorized()
  throw new ApiError(res.status, data?.error?.message ?? `Request failed (${res.status}).`, data?.error?.details ?? [])
}

export const api = {
  get: (path, query, opts) => request('GET', path, { ...opts, query }),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  del: (path, opts) => request('DELETE', path, opts),
  // a file (PDF, CSV, image) as a Blob, sent with the login token
  blob: async (path, query) => (await request('GET', path, { query, raw: true })).blob(),
}

// ApiError details -> { field: message } for forms
export function fieldErrors(err) {
  return Object.fromEntries((err?.details ?? []).map((d) => [d.field, d.message]))
}
