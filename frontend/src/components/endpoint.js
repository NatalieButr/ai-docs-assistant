const ENDPOINT = /^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)/

/** "GET /api/v1/tasks" -> { method: 'GET', path: '/api/v1/tasks' }, or null for any other text. */
export function parseEndpoint(text) {
  const match = ENDPOINT.exec(String(text ?? '').trim())
  return match ? { method: match[1], path: match[2] } : null
}
