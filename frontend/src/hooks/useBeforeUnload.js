import { useEffect } from 'react'

/** Ask the browser to confirm leaving the page while `enabled` is true (for example, unsaved edits). */
export function useBeforeUnload(enabled) {
  useEffect(() => {
    if (!enabled) return undefined
    const handler = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [enabled])
}
