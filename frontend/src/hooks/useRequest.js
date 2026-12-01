import { useCallback, useRef, useState } from 'react'
import { isAbortError } from '../api/client.js'

/**
 * Run a request on demand (form submit, save button) and track its state.
 * Starting a new run aborts the previous one. A run is not aborted when its tab is hidden, so a long
 * generation keeps going while the user looks at other tabs.
 *
 * @template T
 * @param {(...args: any[]) => Promise<T>} requestFn called with the run arguments plus an AbortSignal
 */
export function useRequest(requestFn) {
  const [state, setState] = useState({ data: undefined, error: null, isLoading: false })
  const controllerRef = useRef(null)

  const run = useCallback(
    async (...args) => {
      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller
      setState((prev) => ({ data: prev.data, error: null, isLoading: true }))
      try {
        const data = await requestFn(...args, controller.signal)
        setState({ data, error: null, isLoading: false })
        return data
      } catch (error) {
        if (isAbortError(error)) return undefined
        setState({ data: undefined, error, isLoading: false })
        return undefined
      }
    },
    [requestFn],
  )

  const reset = useCallback(() => setState({ data: undefined, error: null, isLoading: false }), [])

  return { ...state, run, reset }
}
