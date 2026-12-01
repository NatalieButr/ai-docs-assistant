import { api, docNameFromPath } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import Markdown from '../../components/Markdown.jsx'
import QueryForm from '../../components/QueryForm.jsx'
import { useElapsedSeconds } from '../../hooks/useElapsedSeconds.js'
import { useRequest } from '../../hooks/useRequest.js'

const EXAMPLES = ['GET /api/v1/orders returns the list of orders of the current user']

const hint = (
  <p className="hint">
    The generator writes a draft, then the format check and the validator model review it. Only an approved document is
    saved to docs/. Two local models can take a minute or two.
  </p>
)

function GenerateResult({ result, onEdit }) {
  const docName = docNameFromPath(result.file_path)
  return (
    <>
      <Alert variant={result.success ? 'success' : 'info'}>
        {result.message}
        {docName ? (
          <>
            {' '}
            <button type="button" className="button-link" onClick={() => onEdit(docName)}>
              Open {result.file_path}
            </button>
          </>
        ) : null}
      </Alert>
      {result.content ? (
        <article className="card" aria-label="Generated document">
          <Markdown>{result.content}</Markdown>
        </article>
      ) : null}
    </>
  )
}

export default function GeneratePage({ onEdit }) {
  const { data: result, error, isLoading, run } = useRequest(api.generate)
  const elapsed = useElapsedSeconds(isLoading)

  return (
    <>
      <QueryForm
        label="Describe the new endpoint"
        placeholder="Method, path, parameters and response"
        submitLabel="Generate"
        busyLabel={`Generating… ${elapsed}s`}
        isBusy={isLoading}
        onSubmit={run}
        examples={EXAMPLES}
      />
      {hint}
      {error ? <Alert variant="error">{error.message}</Alert> : null}
      {result && !isLoading ? <GenerateResult result={result} onEdit={onEdit} /> : null}
    </>
  )
}
