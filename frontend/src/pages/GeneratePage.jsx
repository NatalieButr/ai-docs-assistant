import { useState } from 'react'
import { api, docNameFromPath } from '../api.js'
import Markdown from '../Markdown.jsx'
import QueryForm from './QueryForm.jsx'

export default function GeneratePage({ onEdit }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const generate = async (query) => {
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api.generate(query))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const docName = docNameFromPath(result?.file_path)

  return (
    <section>
      <QueryForm
        placeholder="Describe a new endpoint: method, path, parameters and response"
        buttonLabel="Generate"
        busyLabel="Generating…"
        busy={busy}
        onSubmit={generate}
        examples={['GET /api/v1/orders returns the list of orders of the current user']}
      />
      <p className="hint">
        The generator writes a draft, the format check and the validator model review it, and only an approved
        document is saved to docs/. Running two local models can take a minute or two.
      </p>

      {error && <p className="alert error">{error}</p>}

      {result && (
        <p className={result.success ? 'alert success' : 'alert'}>
          {result.message}
          {result.file_path && docName && (
            <>
              {' '}
              <button className="link" onClick={() => onEdit(docName)}>Open {result.file_path}</button>
            </>
          )}
        </p>
      )}

      {result?.content && (
        <article className="card">
          <Markdown>{result.content}</Markdown>
        </article>
      )}
    </section>
  )
}
