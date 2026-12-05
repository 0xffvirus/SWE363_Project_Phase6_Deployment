import { useCallback, useMemo } from 'react'
import { useAuth } from '../context/authContext'
import { useToast } from '../context/toastContext'
import { useApi } from './useApi'
import { api } from '../lib/api'
import { ROLES, RULES } from '../lib/constants'
import { daysUntil } from '../lib/format'

/**
 * Save / unsave listings for the logged-in student (FR-S6, FR-S7).
 *
 *   const { savedRows, isSaved, toggleSave, setReminder, canSave, loading, error } = useSavedListings()
 *
 *   savedRows          -> [{ id, listingId, savedAt, reminder, listing }] from GET /api/saved
 *   isSaved(listingId) -> boolean
 *   toggleSave(listingId) -> saves or unsaves and shows a toast. Returns false for guests
 *                            (the caller should then open <LoginPromptModal />)
 *   setReminder(listingId, true|false) -> turn the 2-day reminder on/off for one saved listing
 */
export function useSavedListings() {
  const { role } = useAuth()
  const toast = useToast()
  const canSave = role === ROLES.STUDENT
  const { data, loading, error, setData, reload } = useApi(canSave ? '/saved' : null)
  const savedRows = useMemo(() => data?.data ?? [], [data])

  const isSaved = useCallback((listingId) => savedRows.some((s) => s.listingId === listingId), [savedRows])

  const toggleSave = useCallback(
    async (listingId) => {
      if (!canSave) return false
      try {
        if (savedRows.some((s) => s.listingId === listingId)) {
          await api.del(`/saved/${listingId}`)
          setData((d) => ({ ...d, data: d.data.filter((s) => s.listingId !== listingId) }))
          toast.info('Removed from saved.')
          return true
        }
        const row = await api.put(`/saved/${listingId}`, {})
        setData((d) => ({ ...d, data: [row, ...(d?.data ?? [])] }))
        // FR-S7: no reminder when less than 2 days are left
        if (row.listing && daysUntil(row.listing.deadline) < RULES.REMINDER_DAYS_BEFORE) toast.success('Saved. This listing closes soon.')
        else toast.success('Saved.')
      } catch (err) {
        toast.error(err.message)
      }
      return true
    },
    [canSave, savedRows, setData, toast],
  )

  const setReminder = useCallback(
    async (listingId, on) => {
      try {
        await api.patch(`/saved/${listingId}`, { reminder: on })
        setData((d) => ({ ...d, data: d.data.map((s) => (s.listingId === listingId ? { ...s, reminder: on } : s)) }))
        toast.success(on ? 'Reminder turned on.' : 'Reminder turned off.')
      } catch (err) {
        toast.error(err.message)
      }
    },
    [setData, toast],
  )

  return { savedRows, isSaved, toggleSave, setReminder, canSave, loading, error, reload }
}
