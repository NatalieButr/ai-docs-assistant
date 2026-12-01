import { useState } from 'react'
import { api, docNameFromPath } from '../api.js'
import Markdown from '../Markdown.jsx'
import QueryForm from './QueryForm.jsx'

export default function SearchPage({ onEdit }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const search = async (query) => {
    setBusy(true)
    setError(null)
    try {
      setResult(await api.search(query))
    } catch (err) {
      setResult(null)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const docName = docNameFromPath(result?.source)

  return (
    <section>
      <QueryForm
        placeholder="Describe the endpoint you are looking for, e.g. endpoint that returns the user profile"
        buttonLabel="Search"
        busyLabel="Searching…"
        busy={busy}
        onSubmit={search}
        examples={['user profile', 'update a task status', 'list of users']}
      />

      {error && <p className="alert error">{error}</p>}

      {result && !result.found && <p className="alert">{result.message}</p>}

      {result?.found && (
        <article className="card">
          <div className="card-meta">
            <span className="file">{result.source}</span>
            {result.score != null && <span className="score">similarity {result.score.toFixed(3)}</span>}
            {docName && (
              <button className="link" onClick={() => onEdit(docName)}>Edit</button>
            )}
          </div>
          <Markdown>{result.content}</Markdown>
        </article>
      )}
    </section>
  )
}
