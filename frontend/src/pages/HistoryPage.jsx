import { useEffect, useState } from 'react'
import { api } from '../api.js'
import Markdown from '../Markdown.jsx'

const FILTERS = [
  { id: '', label: 'All' },
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
]

function formatTime(iso) {
  return new Date(iso).toLocaleString()
}

export default function HistoryPage() {
  const [filter, setFilter] = useState('')
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    setItems(null)
    setError(null)
    api.history(filter).then(setItems).catch((err) => setError(err.message))
  }, [filter])

  return (
    <section>
      <div className="filters">
        {FILTERS.map(({ id, label }) => (
          <button key={id} className={filter === id ? 'chip active' : 'chip'} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="alert error">{error}</p>}
      {items?.length === 0 && <p className="empty">No requests yet.</p>}

      <ul className="history">
        {items?.map((item) => {
          const isOpen = expanded === item.id
          const isDoc = item.result?.startsWith('###')
          return (
            <li key={item.id} className="history-item">
              <button className="history-row" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.id)}>
                <span className={`badge badge-${item.type}`}>{item.type}</span>
                <span className="history-query">{item.query}</span>
                <span className="score">{item.score != null ? item.score.toFixed(3) : '—'}</span>
                <span className="time">{formatTime(item.created_at)}</span>
              </button>
              {isOpen && (
                <div className="history-result">
                  {!item.result && <p className="empty">Nothing found.</p>}
                  {item.result && (isDoc ? <Markdown>{item.result}</Markdown> : <p>{item.result}</p>)}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
