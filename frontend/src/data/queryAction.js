/**
 * Build a form action for useActionState that sends the "query" field to `request`.
 * The state keeps the last successful result, so an error does not wipe what is on screen.
 * onSuccess runs after a successful request, for example to refresh the cached history.
 */
export function queryAction(request, onSuccess) {
  return async (previous, formData) => {
    const query = String(formData.get('query') ?? '').trim()
    if (!query) return previous
    try {
      const result = await request(query)
      onSuccess?.(result)
      return { result, error: null }
    } catch (error) {
      return { result: previous.result, error }
    }
  }
}

export const initialQueryState = { result: null, error: null }
