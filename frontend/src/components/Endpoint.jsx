import { parseEndpoint } from './endpoint.js'

/** HTTP method chip, colored by method, so GET / POST / PATCH / DELETE read at a glance. */
export function MethodChip({ method }) {
  return <span className={`method method-${method.toLowerCase()}`}>{method}</span>
}

/** "GET /api/v1/tasks" as a method chip and a path. Falls back to plain text for anything else. */
export default function Endpoint({ title }) {
  const endpoint = parseEndpoint(title)
  if (!endpoint) return <span className="endpoint-path">{title}</span>
  return (
    <span className="endpoint">
      <MethodChip method={endpoint.method} /> <code className="endpoint-path">{endpoint.path}</code>
    </span>
  )
}
