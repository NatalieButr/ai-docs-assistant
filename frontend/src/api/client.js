/**
 * Thin client for the FastAPI endpoints.
 * Every call accepts an optional AbortSignal and throws ApiError on a non-2xx response.
 */

/** @typedef {{ found: boolean, content: string | null, message: string | null, source: string | null, score: number | null }} SearchResponse */
/** @typedef {{ success: boolean, message: string, content: string | null, file_path: string | null }} GenerateResponse */
/** @typedef {{ id: number, query: string, type: 'search' | 'generate', result: string | null, score: number | null, created_at: string }} HistoryItem */
/** @typedef {{ name: string, title: string, size: number }} DocumentSummary */
/** @typedef {{ name: string, file_path: string, content: string }} DocumentContent */
/** @typedef {{ status: string, checks: Record<string, boolean> }} HealthReport */

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {unknown} data
   */
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

/** Turn FastAPI's `detail` (a string or a list of validation errors) into one readable message. */
export function errorMessage(data, status) {
  const detail = data?.detail
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join('; ')
  if (typeof detail === 'string') return detail
  return `Request failed with status ${status}`
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(path, {
    method,
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(errorMessage(data, response.status), response.status, data)
  return data
}

export const api = {
  /** /health answers 503 with the same report when a check fails, so return the report either way. */
  async health(signal) {
    try {
      return await request('/health', { signal })
    } catch (error) {
      if (error instanceof ApiError && error.status === 503 && error.data?.checks) return error.data
      throw error
    }
  },
  /** @returns {Promise<SearchResponse>} */
  search: (query, signal) => request('/search', { method: 'POST', body: { query }, signal }),
  /** @returns {Promise<GenerateResponse>} */
  generate: (query, signal) => request('/generate', { method: 'POST', body: { query }, signal }),
  /** @returns {Promise<HistoryItem[]>} */
  history: (type, signal) => {
    const params = new URLSearchParams({ limit: '100' })
    if (type) params.set('type', type)
    return request(`/history?${params}`, { signal })
  },
  /** @returns {Promise<DocumentSummary[]>} */
  listDocuments: (signal) => request('/documents', { signal }),
  /** @returns {Promise<DocumentContent>} */
  getDocument: (name, signal) => request(`/documents/${encodeURIComponent(name)}`, { signal }),
  /** @returns {Promise<DocumentContent>} */
  saveDocument: (name, content, signal) =>
    request(`/documents/${encodeURIComponent(name)}`, { method: 'PUT', body: { content }, signal }),
}

/** "docs/get_tasks.md" -> "get_tasks" */
export function docNameFromPath(path) {
  if (!path) return null
  return path.split('/').pop().replace(/\.md$/, '')
}

export function isAbortError(error) {
  return error?.name === 'AbortError'
}
