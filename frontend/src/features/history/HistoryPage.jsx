import { Suspense, use, useCallback, useState, useTransition } from 'react'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import ErrorBoundary from '../../components/ErrorBoundary.jsx'
import { invalidate } from '../../data/cache.js'
import { useData } from '../../data/dataContext.js'
import { historyResource } from '../../data/resources.js'
import HistoryItem from './HistoryItem.jsx'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
]

const loadingMessage = <p className="muted">Loading history…</p>
const emptyMessage = <p className="muted">No requests yet.</p>

function HistoryList({ filter, isPending }) {
  useData() // re-render with a fresh promise after refresh('history')
  const items = use(historyResource(filter))
  const [expandedId, setExpandedId] = useState(null)
  // Stable across renders, so memoized rows re-render only when their own props change.
  const toggle = useCallback((id) => setExpandedId((current) => (current === id ? null : id)), [])

  if (items.length === 0) return emptyMessage
  return (
    <ul className={isPending ? 'history is-pending' : 'history'} aria-busy={isPending}>
      {items.map((item) => (
        <HistoryItem key={item.id} item={item} isOpen={expandedId === item.id} onToggle={toggle} />
      ))}
    </ul>
  )
}

/**
 * Request history, read with use() under Suspense.
 * Changing the filter is a transition: the current list stays on screen (dimmed) until the new one is ready.
 * Search and generate refresh the cached history, so it is up to date whenever the tab is opened.
 */
export default function HistoryPage() {
  const [filter, setFilter] = useState('')
  const [isPending, startTransition] = useTransition()

  return (
    <>
      <div className="filters" role="group" aria-label="Filter by request type">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="chip"
            aria-pressed={filter === id}
            onClick={() => startTransition(() => setFilter(id))}
          >
            {label}
          </button>
        ))}
      </div>

      <ErrorBoundary resetKey={filter} onReset={() => invalidate('history')} fallback={ErrorAlert}>
        <Suspense fallback={loadingMessage}>
          <HistoryList filter={filter} isPending={isPending} />
        </Suspense>
      </ErrorBoundary>
    </>
  )
}
