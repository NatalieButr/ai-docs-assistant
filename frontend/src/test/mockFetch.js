import { vi } from 'vitest'

/**
 * Replace global fetch with a small router.
 * routes: { 'GET /documents': handler } where handler(body, url) returns [status, json] or json (status 200).
 * Returns the vi.fn so tests can inspect calls.
 */
export function mockFetch(routes) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method ?? 'GET'
    const path = new URL(url, 'http://localhost').pathname
    const handler = routes[`${method} ${path}`]
    if (!handler) throw new Error(`Unexpected request: ${method} ${url}`)
    const body = options.body ? JSON.parse(options.body) : undefined
    const result = await handler(body, url)
    const [status, json] = Array.isArray(result) && typeof result[0] === 'number' ? result : [200, result]
    return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const VALID_DOC = [
  '### GET /api/v1/tasks',
  '**Description**: Returns the tasks of the current user.',
  '**Parameters**: none',
  '**Response**:',
  '```json',
  '[{"id": 1}]',
  '```',
].join('\n')
