import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { isAbortError } from '../api/client.js'

/**
 * Load data for a key and reload it whenever the key changes.
 * A null key skips loading and keeps the last result.
 * Responses for an outdated key are aborted, so a slow old request never overwrites a newer one.
 *
 * @template T
 * @param {string | null} key
 * @param {(signal: AbortSignal) => Promise<T>} fetcher
 */
export function useFetch(key, fetcher) {
  const [reloads, setReloads] = useState(0)
  const [state, setState] = useState({ key: null, data: undefined, error: null })
  const load = useEffectEvent((signal) => fetcher(signal))
  const requestKey = key === null ? null : `${key}#${reloads}`

  useEffect(() => {
    if (requestKey === null) return undefined
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => setState({ key: requestKey, data, error: null }),
      (error) => {
        if (!isAbortError(error)) setState((prev) => ({ key: requestKey, data: prev.data, error }))
      },
    )
    return () => controller.abort()
  }, [requestKey])

  const reload = useCallback(() => setReloads((count) => count + 1), [])

  return {
    /** @type {T | undefined} */
    data: state.data,
    error: state.error,
    isLoading: requestKey !== null && requestKey !== state.key,
    reload,
  }
}
