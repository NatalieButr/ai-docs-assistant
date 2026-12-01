import { useState } from 'react'

export default function QueryForm({ placeholder, buttonLabel, busyLabel, busy, onSubmit, examples = [] }) {
  const [query, setQuery] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (query.trim() && !busy) onSubmit(query.trim())
  }

  return (
    <form className="query-form" onSubmit={submit}>
      <textarea
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(event)
        }}
        placeholder={placeholder}
        rows={3}
        maxLength={4000}
      />
      <div className="form-row">
        <div className="examples">
          {examples.map((example) => (
            <button type="button" key={example} className="chip" onClick={() => setQuery(example)}>
              {example}
            </button>
          ))}
        </div>
        <button type="submit" className="primary" disabled={busy || !query.trim()}>
          {busy ? busyLabel : buttonLabel}
        </button>
      </div>
    </form>
  )
}
