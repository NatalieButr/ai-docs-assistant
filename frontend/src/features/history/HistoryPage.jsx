import { useCallback, useState } from 'react'
import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import { useFetch } from '../../hooks/useFetch.js'
import HistoryItem from './HistoryItem.jsx'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
]

const loadingMessage = <p className="muted">Loading history…</p>
const emptyMessage = <p className="muted">No requests yet.</p>

/** Request history. The App shows it inside <Activity>, so it reloads every time the tab is opened. */
export default function HistoryPage() {
  const [filter, setFilter] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const { data: items, error, isLoading } = useFetch(`history:${filter}`, (signal) => api.history(filter, signal))

  // Stable across renders, so memoized rows re-render only when their own props change.
  const toggle = useCallback((id) => setExpandedId((current) => (current === id ? null : id)), [])

  return (
    <>
      <div className="filters" role="group" aria-label="Filter by request type">
        {FILTERS.map(({ id, label }) => (
          <button key={id} type="button" className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      {error ? <Alert variant="error">{error.message}</Alert> : null}
      {isLoading && !items ? loadingMessage : null}
      {items?.length === 0 ? emptyMessage : null}

      <ul className="history" aria-busy={isLoading}>
        {items?.map((item) => (
          <HistoryItem key={item.id} item={item} isOpen={expandedId === item.id} onToggle={toggle} />
        ))}
      </ul>
    </>
  )
}
