import { useCallback, useMemo, useState, useTransition } from 'react'
import { invalidate } from './cache.js'
import { DataContext } from './dataContext.js'

/**
 * Owns the cache "version". refresh() drops cache entries and bumps the version inside a transition,
 * so components that read with use() re-render with fresh promises while React keeps showing the
 * current data instead of a Suspense fallback.
 */
export default function DataProvider({ children }) {
  const [version, setVersion] = useState(0)
  const [isRefreshing, startTransition] = useTransition()

  const refresh = useCallback((...prefixes) => {
    invalidate(...prefixes)
    startTransition(() => setVersion((value) => value + 1))
  }, [])

  const value = useMemo(() => ({ version, refresh, isRefreshing }), [version, refresh, isRefreshing])
  return <DataContext value={value}>{children}</DataContext>
}
