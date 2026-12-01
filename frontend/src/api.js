// Thin wrapper around the FastAPI endpoints. Throws an Error with the server's detail on failure.

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join('; ')
      : detail || `Request failed with status ${response.status}`
    const error = new Error(message)
    error.status = response.status
    error.data = data
    throw error
  }
  return data
}

export const api = {
  health: () => request('/health'),
  search: (query) => request('/search', { method: 'POST', body: JSON.stringify({ query }) }),
  generate: (query) => request('/generate', { method: 'POST', body: JSON.stringify({ query }) }),
  history: (type) => request(`/history?limit=100${type ? `&type=${type}` : ''}`),
  listDocuments: () => request('/documents'),
  getDocument: (name) => request(`/documents/${encodeURIComponent(name)}`),
  saveDocument: (name, content) =>
    request(`/documents/${encodeURIComponent(name)}`, { method: 'PUT', body: JSON.stringify({ content }) }),
}

// "docs/get_tasks.md" -> "get_tasks"
export function docNameFromPath(path) {
  if (!path) return null
  return path.split('/').pop().replace(/\.md$/, '')
}
