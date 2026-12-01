import { useId, useState } from 'react'
import SubmitButton from './SubmitButton.jsx'

/**
 * Query form driven by a React form action (pass the dispatch function from useActionState).
 * The textarea is named "query", so the action reads it from FormData. Submits with the button or Cmd/Ctrl+Enter.
 */
export default function QueryForm({ label, placeholder, submitLabel, pendingLabel, action, examples = [] }) {
  const [query, setQuery] = useState('')
  const inputId = useId()

  return (
    <form className="query-form" action={action}>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <textarea
        id={inputId}
        name="query"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && query.trim()) {
            event.preventDefault()
            event.currentTarget.form.requestSubmit()
          }
        }}
        placeholder={placeholder}
        rows={3}
        maxLength={4000}
        required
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
        <SubmitButton pendingLabel={pendingLabel} disabled={!query.trim()}>
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  )
}
