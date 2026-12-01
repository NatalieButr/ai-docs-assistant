import { api } from '../api/client.js'
import { useFetch } from '../hooks/useFetch.js'

export default function HealthBadge() {
  const { data, error, isLoading } = useFetch('health', api.health)

  let status = 'checking'
  let title = 'Checking services'
  if (error) {
    status = 'unreachable'
    title = 'The API is not reachable'
  } else if (data && !isLoading) {
    status = data.status
    const failed = Object.entries(data.checks ?? {})
      .filter(([, ok]) => !ok)
      .map(([name]) => name)
    title = failed.length ? `Failing checks: ${failed.join(', ')}` : 'All checks pass'
  }

  return (
    <p className={`health health-${status}`} title={title} role="status">
      <span className="dot" aria-hidden="true" />
      <span className="visually-hidden">Service status: </span>
      {status}
      {status !== 'checking' && status !== 'healthy' ? <span className="visually-hidden">. {title}</span> : null}
    </p>
  )
}
