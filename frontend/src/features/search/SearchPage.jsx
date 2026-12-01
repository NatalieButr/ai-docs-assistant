import { useActionState } from 'react'
import { api, docNameFromPath } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import Markdown from '../../components/Markdown.jsx'
import QueryForm from '../../components/QueryForm.jsx'
import { useData } from '../../data/dataContext.js'
import { initialQueryState, queryAction } from '../../data/queryAction.js'

const EXAMPLES = ['user profile', 'update a task status', 'list of users']

function SearchResult({ result, onEdit }) {
  if (!result.found) return <Alert>{result.message}</Alert>
  const docName = docNameFromPath(result.source)
  return (
    <article className="card" aria-label="Search result">
      <div className="card-meta">
        <span className="file-name">{result.source}</span>
        {result.score != null ? <span className="score">similarity {result.score.toFixed(3)}</span> : null}
        {docName ? (
          <button type="button" className="button-secondary card-action" onClick={() => onEdit(docName)}>
            Edit document
          </button>
        ) : null}
      </div>
      <Markdown>{result.content}</Markdown>
    </article>
  )
}

export default function SearchPage({ onEdit }) {
  const { refresh } = useData()
  // Every search is written to the request history, so the cached history is refreshed after it.
  const [{ result, error }, searchAction] = useActionState(
    queryAction(api.search, () => refresh('history')),
    initialQueryState,
  )

  return (
    <>
      <QueryForm
        label="What endpoint are you looking for?"
        placeholder="For example: endpoint that returns the user profile"
        submitLabel="Search"
        pendingLabel="Searching…"
        action={searchAction}
        examples={EXAMPLES}
      />
      {error ? <Alert variant="error">{error.message}</Alert> : null}
      {result ? <SearchResult result={result} onEdit={onEdit} /> : null}
    </>
  )
}
