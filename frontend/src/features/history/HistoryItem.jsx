import Markdown from '../../components/Markdown.jsx'

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function HistoryItem({ item, isOpen, onToggle }) {
  const resultId = `history-result-${item.id}`
  const isDocument = item.result?.startsWith('###')

  return (
    <li className="history-item">
      <button type="button" className="history-row" aria-expanded={isOpen} aria-controls={resultId} onClick={onToggle}>
        <span className={`badge badge-${item.type}`}>{item.type}</span>
        <span className="history-query">{item.query}</span>
        <span className="mono" aria-label="Similarity score">
          {item.score != null ? item.score.toFixed(3) : '—'}
        </span>
        <time className="mono" dateTime={item.created_at}>
          {timeFormat.format(new Date(item.created_at))}
        </time>
      </button>
      {isOpen && (
        <div id={resultId} className="history-result">
          {!item.result && <p className="muted">Nothing found.</p>}
          {item.result && (isDocument ? <Markdown>{item.result}</Markdown> : <p>{item.result}</p>)}
        </div>
      )}
    </li>
  )
}
