/**
 * A minimal promise cache for React's use().
 * use() needs the same promise on every render, so reads go through cached(key, fetcher).
 * Keys look like "history:search" or "document:get_tasks"; invalidate("history") drops every history entry.
 * A rejected promise stays cached until it is invalidated, so an error boundary shows the error
 * instead of re-fetching in a loop; its "Try again" button invalidates the key.
 */
const promises = new Map()

export function cached(key, fetcher) {
  let promise = promises.get(key)
  if (!promise) {
    promise = fetcher()
    promises.set(key, promise)
  }
  return promise
}

export function invalidate(...prefixes) {
  for (const key of promises.keys()) {
    if (prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}:`))) promises.delete(key)
  }
}

/** Test helper: forget everything. */
export function clearCache() {
  promises.clear()
}
