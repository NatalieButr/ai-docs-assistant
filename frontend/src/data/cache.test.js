import { expect, it, vi } from 'vitest'
import { cached, invalidate } from './cache.js'

it('returns the same promise for a key until it is invalidated', () => {
  const fetcher = vi.fn(() => Promise.resolve('data'))
  const first = cached('history:all', fetcher)
  expect(cached('history:all', fetcher)).toBe(first)
  expect(fetcher).toHaveBeenCalledOnce()

  invalidate('history')
  expect(cached('history:all', fetcher)).not.toBe(first)
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it('invalidates by exact key or "prefix:" only', () => {
  const fetcher = vi.fn(() => Promise.resolve())
  cached('documents', fetcher)
  cached('document:get_tasks', fetcher)
  cached('document:get_users', fetcher)

  invalidate('document:get_tasks')
  cached('documents', fetcher)
  cached('document:get_users', fetcher)
  expect(fetcher).toHaveBeenCalledTimes(3)

  invalidate('document')
  cached('document:get_users', fetcher)
  cached('documents', fetcher)
  expect(fetcher).toHaveBeenCalledTimes(4)
})
