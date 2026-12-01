import { useState } from 'react'
import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import { useFetch } from '../../hooks/useFetch.js'
import HistoryItem from './HistoryItem.jsx'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
]

/**
 * @param {{ visit: number }} props  visit counts how many times the tab was opened.
 * Nothing loads before the first visit, and each new visit reloads the list.
 */
export default function HistoryPage({ visit }) {
  const [filter, setFilter] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const {
    data: items,
    error,
    isLoading,
  } = useFetch(visit ? `history:${filter}:${visit}` : null, (signal) => api.history(filter, signal))

  return (
    <>
      <div className="filters" role="group" aria-label="Filter by request type">
        {FILTERS.map(({ id, label }) => (
          <button key={id} type="button" className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      {error && <Alert variant="error">{error.message}</Alert>}
      {isLoading && !items && <p className="muted">Loading history…</p>}
      {items?.length === 0 && <p className="muted">No requests yet.</p>}

      <ul className="history" aria-busy={isLoading}>
        {items?.map((item) => (
          <HistoryItem
            key={item.id}
            item={item}
            isOpen={expandedId === item.id}
            onToggle={() => setExpandedId((current) => (current === item.id ? null : item.id))}
          />
        ))}
      </ul>
    </>
  )
}
