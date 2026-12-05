import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

/**
 * Load data from the API when the component mounts (and again when path/query change).
 *
 *   const { data, error, loading, reload, setData } = useApi(`/listings/${id}`)
 *   const { data } = useApi('/listings', { q, page })
 *   useApi(id ? `/listings/${id}` : null)   -> null path skips the request
 *
 * setData lets a page update what it shows after a mutation without refetching.
 */
export function useApi(path, query) {
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : null
  const [state, setState] = useState({ key: null, data: undefined, error: null })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    api
      .get(path, query, { signal: controller.signal })
      .then((data) => setState({ key, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ key, data: undefined, error })
      })
    return () => controller.abort()
    // key covers path and query
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const setData = useCallback((fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), [])

  const current = state.key === key
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : null,
    loading: Boolean(key) && (!current || (state.data === undefined && !state.error)),
    reload,
    setData,
  }
}
