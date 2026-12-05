import { useCallback, useEffect } from 'react'
import { useAuth } from '../context/authContext'
import { useApi } from './useApi'
import { api } from '../lib/api'

const POLL_MS = 60 * 1000

/**
 * Notifications of the logged-in user (FR-S10), newest first. Used by the bell in the navbar
 * and by the full notifications page. Checks the server again every minute.
 *
 *   const { items, unreadCount, loading, error, markRead, markAllRead } = useNotifications()
 */
export function useNotifications() {
  const { user } = useAuth()
  const { data, loading, error, reload, setData } = useApi(user ? '/notifications' : null, { limit: 100 })

  useEffect(() => {
    if (!user) return
    const timer = setInterval(reload, POLL_MS)
    return () => clearInterval(timer)
  }, [reload, user])

  const markRead = useCallback(
    (id) => {
      setData((d) => d && { ...d, data: d.data.map((n) => (n.id === id ? { ...n, read: true } : n)), unreadCount: Math.max(0, d.unreadCount - 1) })
      api.patch(`/notifications/${id}/read`).catch(reload)
    },
    [reload, setData],
  )

  const markAllRead = useCallback(() => {
    setData((d) => d && { ...d, data: d.data.map((n) => ({ ...n, read: true })), unreadCount: 0 })
    api.post('/notifications/read-all').catch(reload)
  }, [reload, setData])

  return { items: data?.data ?? [], unreadCount: data?.unreadCount ?? 0, loading, error, markRead, markAllRead, reload }
}
