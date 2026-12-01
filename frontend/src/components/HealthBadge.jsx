import { Suspense, use } from 'react'
import { healthResource } from '../data/resources.js'
import ErrorBoundary from './ErrorBoundary.jsx'

function Badge({ status, title }) {
  return (
    <p className={`health health-${status}`} title={title} role="status">
      <span className="dot" aria-hidden="true" />
      <span className="visually-hidden">Service status: </span>
      {status}
      {status !== 'checking' && status !== 'healthy' ? <span className="visually-hidden">. {title}</span> : null}
    </p>
  )
}

function HealthStatus() {
  const report = use(healthResource())
  const failed = Object.entries(report.checks ?? {})
    .filter(([, ok]) => !ok)
    .map(([name]) => name)
  const title = failed.length ? `Failing checks: ${failed.join(', ')}` : 'All checks pass'
  return <Badge status={report.status} title={title} />
}

const checking = <Badge status="checking" title="Checking services" />
const unreachable = () => <Badge status="unreachable" title="The API is not reachable" />

export default function HealthBadge() {
  return (
    <ErrorBoundary fallback={unreachable}>
      <Suspense fallback={checking}>
        <HealthStatus />
      </Suspense>
    </ErrorBoundary>
  )
}
