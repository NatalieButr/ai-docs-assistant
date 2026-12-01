import { createContext, useContext } from 'react'

export const DataContext = createContext({ version: 0, refresh: () => {}, isRefreshing: false })

/**
 * Subscribe to cache refreshes. Read it in every component that calls use(cached(...)),
 * so it re-renders and picks up a fresh promise after refresh().
 */
export function useData() {
  return useContext(DataContext)
}
