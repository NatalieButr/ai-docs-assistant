import { memo } from 'react'
import Markdown from '../../components/Markdown.jsx'

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const nothingFound = <p className="muted">Nothing found.</p>

function HistoryItem({ item, isOpen, onToggle }) {
  const resultId = `history-result-${item.id}`
  const isDocument = item.result?.startsWith('###') ?? false

  let result = nothingFound
  if (item.result) result = isDocument ? <Markdown>{item.result}</Markdown> : <p>{item.result}</p>

  return (
    <li className="history-item">
      <button
        type="button"
        className="history-row"
        aria-expanded={isOpen}
        aria-controls={resultId}
        onClick={() => onToggle(item.id)}
      >
        <span className={`badge badge-${item.type}`}>{item.type}</span>
        <span className="history-query">{item.query}</span>
        <span className="score" aria-label="Similarity score">
          {item.score != null ? item.score.toFixed(3) : '—'}
        </span>
        <time className="time" dateTime={item.created_at}>
          {timeFormat.format(new Date(item.created_at))}
        </time>
      </button>
      {isOpen ? (
        <div id={resultId} className="history-result">
          {result}
        </div>
      ) : null}
    </li>
  )
}

/** Memoized: expanding one row does not re-render the other rows. */
export default memo(HistoryItem)
