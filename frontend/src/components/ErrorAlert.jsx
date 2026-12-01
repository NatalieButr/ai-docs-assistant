import Alert from './Alert.jsx'

/** Error boundary fallback with a retry button. */
export default function ErrorAlert({ error, reset }) {
  return (
    <Alert variant="error">
      {error.message}{' '}
      <button type="button" className="button-link" onClick={reset}>
        Try again
      </button>
    </Alert>
  )
}
