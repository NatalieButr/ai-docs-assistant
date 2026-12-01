import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useFetch } from './useFetch.js'

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

it('loads data for a key', async () => {
  const { result } = renderHook(() => useFetch('a', async () => 'data'))
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.data).toBe('data'))
  expect(result.current.isLoading).toBe(false)
})

it('aborts the request for an outdated key', async () => {
  const first = deferred()
  const signals = []
  const fetcher = vi.fn((signal) => {
    signals.push(signal)
    return signals.length === 1 ? first.promise : Promise.resolve('second')
  })
  const { result, rerender } = renderHook(({ key }) => useFetch(key, fetcher), { initialProps: { key: 'a' } })
  rerender({ key: 'b' })
  await waitFor(() => expect(result.current.data).toBe('second'))
  expect(signals[0].aborted).toBe(true)
})

it('skips loading for a null key', () => {
  const fetcher = vi.fn()
  const { result } = renderHook(() => useFetch(null, fetcher))
  expect(fetcher).not.toHaveBeenCalled()
  expect(result.current.isLoading).toBe(false)
})

it('reloads on demand and keeps errors', async () => {
  const fetcher = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce('ok')
  const { result } = renderHook(() => useFetch('a', fetcher))
  await waitFor(() => expect(result.current.error?.message).toBe('boom'))
  act(() => result.current.reload())
  await waitFor(() => expect(result.current.data).toBe('ok'))
  expect(result.current.error).toBeNull()
})
