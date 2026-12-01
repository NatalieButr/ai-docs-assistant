import { useId, useState } from 'react'

/** Query textarea with example chips. Submits with the button or Cmd/Ctrl+Enter. */
export default function QueryForm({ label, placeholder, submitLabel, busyLabel, isBusy, onSubmit, examples = [] }) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const trimmed = query.trim()
  const canSubmit = trimmed.length > 0 && !isBusy

  const submit = (event) => {
    event.preventDefault()
    if (canSubmit) onSubmit(trimmed)
  }

  return (
    <form className="query-form" onSubmit={submit} aria-busy={isBusy}>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <textarea
        id={inputId}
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
        {examples.length > 0 ? (
          <div className="examples" aria-label="Examples">
            {examples.map((example) => (
              <button type="button" key={example} className="chip" onClick={() => setQuery(example)}>
                {example}
              </button>
            ))}
          </div>
        ) : null}
        <button type="submit" className="button-primary" disabled={!canSubmit}>
          {isBusy ? busyLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}
