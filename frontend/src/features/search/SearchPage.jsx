import { api, docNameFromPath } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import Markdown from '../../components/Markdown.jsx'
import QueryForm from '../../components/QueryForm.jsx'
import { useRequest } from '../../hooks/useRequest.js'

const EXAMPLES = ['user profile', 'update a task status', 'list of users']

function SearchResult({ result, onEdit }) {
  if (!result.found) return <Alert>{result.message}</Alert>
  const docName = docNameFromPath(result.source)
  return (
    <article className="card" aria-label="Search result">
      <div className="card-meta">
        <span className="mono">{result.source}</span>
        {result.score != null ? <span className="mono">similarity {result.score.toFixed(3)}</span> : null}
        {docName ? (
          <button type="button" className="button-link" onClick={() => onEdit(docName)}>
            Edit document
          </button>
        ) : null}
      </div>
      <Markdown>{result.content}</Markdown>
    </article>
  )
}

export default function SearchPage({ onEdit }) {
  const { data: result, error, isLoading, run } = useRequest(api.search)

  return (
    <>
      <QueryForm
        label="What endpoint are you looking for?"
        placeholder="For example: endpoint that returns the user profile"
        submitLabel="Search"
        busyLabel="Searching…"
        isBusy={isLoading}
        onSubmit={run}
        examples={EXAMPLES}
      />
      {error ? <Alert variant="error">{error.message}</Alert> : null}
      {result ? <SearchResult result={result} onEdit={onEdit} /> : null}
    </>
  )
}
