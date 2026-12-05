/*
  Authentication against the back-end (FR-A1 .. FR-A5): bcrypt + JWT live on the server.
  The JWT is kept in localStorage (src/lib/api.js) and sent as a Bearer token.
  On load we ask GET /api/auth/me who is logged in; until it answers `ready` is false.
*/
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext'
import { api, ApiError, getToken, setToken, setUnauthorizedHandler } from '../lib/api'
import { Spinner } from '../components/ui'

// login error -> the codes pages already switch on: 'invalid' | 'locked' | 'unverified' | 'suspended'
function loginCode(err) {
  if (err.status === 423) return 'locked'
  if (err.status === 403) return /verify/i.test(err.message) ? 'unverified' : 'suspended'
  return 'invalid'
}

// form errors -> { ok: false, field, message } (field is set when the server named one)
const failure = (err) => ({ ok: false, field: err.details?.[0]?.field, message: err.details?.[0]?.message ?? err.message })

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, profile: null })
  const [ready, setReady] = useState(() => !getToken())

  const start = useCallback(({ token, user, profile }) => {
    if (token) setToken(token)
    setSession({ user, profile: profile ?? null })
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setSession({ user: null, profile: null })
  }, [])

  // reload the account and profile (after a profile edit, or to pick up an admin's decision)
  const refresh = useCallback(async () => {
    try {
      start(await api.get('/auth/me'))
    } catch (err) {
      if (err instanceof ApiError && [401, 403].includes(err.status)) logout() // expired, or suspended (FR-AD2)
    } finally {
      setReady(true)
    }
  }, [logout, start])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (getToken()) refresh()
  }, [logout, refresh])

  // FR-A3. Returns { ok: true, account } or { ok: false, code, message }
  const login = useCallback(
    async (email, password) => {
      try {
        const data = await api.post('/auth/login', { email, password })
        start(data)
        return { ok: true, account: data.user }
      } catch (err) {
        return { ok: false, code: loginCode(err), message: err.message }
      }
    },
    [start],
  )

  // FR-A1: an unverified student. Returns { ok, account, verifyToken? } or { ok: false, field, message }
  const registerStudent = useCallback(async (fields) => {
    try {
      const data = await api.post('/auth/register/student', fields)
      return { ok: true, account: data.user, verifyToken: data.verifyToken ?? null }
    } catch (err) {
      return failure(err)
    }
  }, [])

  // FR-A2: the company is logged in straight away and waits on the "pending approval" page
  const registerCompany = useCallback(
    async (fields) => {
      try {
        const data = await api.post('/auth/register/company', fields)
        start(data)
        return { ok: true, account: data.user }
      } catch (err) {
        return failure(err)
      }
    },
    [start],
  )

  // the link in the verification email. Logs the student in.
  const verifyEmail = useCallback(
    async (token) => {
      try {
        const data = await api.post('/auth/verify-email', { token })
        start(data)
        return { ok: true, account: data.user }
      } catch (err) {
        return { ok: false, message: err.message }
      }
    },
    [start],
  )

  // returns the new verify token when the server hands it out (demo, no email service), else null
  const resendVerification = useCallback(async (email) => {
    const data = await api.post('/auth/resend-verification', { email }).catch(() => null)
    return data?.verifyToken ?? null
  }, [])

  // FR-A4 step 1: always "succeeds" so we don't reveal which emails exist. Returns the token in local dev only.
  const requestPasswordReset = useCallback(async (email) => {
    const data = await api.post('/auth/forgot-password', { email }).catch(() => null)
    return data?.resetToken ?? null
  }, [])

  // FR-A4 step 2. Returns { ok } or { ok: false, message }
  const resetPassword = useCallback(async (token, password) => {
    try {
      await api.post('/auth/reset-password', { token, password })
      return { ok: true }
    } catch (err) {
      return failure(err)
    }
  }, [])

  // a page that saved the profile can hand the server's answer back instead of refetching
  const setProfile = useCallback((profile) => setSession((s) => ({ ...s, profile })), [])

  const { user, profile } = session
  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      profile,
      isLoggedIn: Boolean(user),
      ready,
      login,
      logout,
      refresh,
      setProfile,
      registerStudent,
      registerCompany,
      verifyEmail,
      resendVerification,
      requestPasswordReset,
      resetPassword,
    }),
    [user, profile, ready, login, logout, refresh, setProfile, registerStudent, registerCompany, verifyEmail, resendVerification, requestPasswordReset, resetPassword],
  )

  // wait for /auth/me so protected pages don't bounce a logged-in user to /login on refresh
  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner />
      </div>
    )
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
