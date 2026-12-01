import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch } from '../test/mockFetch.js'
import { api, ApiError, docNameFromPath, errorMessage } from './client.js'

afterEach(() => vi.unstubAllGlobals())

describe('errorMessage', () => {
  it('uses a string detail as is', () => {
    expect(errorMessage({ detail: 'Document not found' }, 404)).toBe('Document not found')
  })

  it('joins FastAPI validation errors', () => {
    const data = { detail: [{ msg: 'Field required' }, { msg: 'Too long' }] }
    expect(errorMessage(data, 422)).toBe('Field required; Too long')
  })

  it('falls back to the status code', () => {
    expect(errorMessage(null, 500)).toBe('Request failed with status 500')
  })
})

describe('api', () => {
  it('throws ApiError with the server detail', async () => {
    mockFetch({ 'GET /documents/missing': () => [404, { detail: 'Document not found' }] })
    const error = await api.getDocument('missing').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(404)
    expect(error.message).toBe('Document not found')
  })

  it('returns the health report even when the API answers 503', async () => {
    const report = { status: 'unhealthy', checks: { qdrant: false } }
    mockFetch({ 'GET /health': () => [503, report] })
    await expect(api.health()).resolves.toEqual(report)
  })

  it('sends JSON and encodes document names', async () => {
    const fetchMock = mockFetch({ 'PUT /documents/a%20b': (body) => ({ name: 'a b', content: body.content }) })
    await api.saveDocument('a b', 'text')
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/documents/a%20b')
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(options.body)).toEqual({ content: 'text' })
  })

  it('adds the type filter to the history query', async () => {
    const fetchMock = mockFetch({ 'GET /history': () => [] })
    await api.history('search')
    expect(fetchMock.mock.calls[0][0]).toBe('/history?limit=100&type=search')
  })
})

it('docNameFromPath strips the folder and extension', () => {
  expect(docNameFromPath('docs/get_tasks.md')).toBe('get_tasks')
  expect(docNameFromPath(null)).toBeNull()
})
