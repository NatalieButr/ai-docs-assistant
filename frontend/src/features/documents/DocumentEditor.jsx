import { useActionState, useDeferredValue, useOptimistic, useState } from 'react'
import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import Markdown from '../../components/Markdown.jsx'
import SubmitButton from '../../components/SubmitButton.jsx'
import { useData } from '../../data/dataContext.js'

const initialSaveState = { status: 'idle', error: null }

/**
 * Markdown editor with live preview for one document.
 * Mount it with key={document.file_path} so switching documents starts from a clean state.
 *
 * Saving is a form action (useActionState). While it runs, useOptimistic treats the draft as saved,
 * so "unsaved changes" disappears at once and comes back by itself if the server rejects the document.
 */
export default function DocumentEditor({ document, onDirtyChange }) {
  const { refresh } = useData()
  const [savedContent, setSavedContent] = useState(document.content)
  const [draft, setDraft] = useState(document.content)
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(savedContent)

  const [saveState, saveAction, isSaving] = useActionState(async (_previous, formData) => {
    const content = String(formData.get('content') ?? '')
    setOptimisticSaved(content.trim())
    try {
      const saved = await api.saveDocument(document.name, content)
      setSavedContent(saved.content)
      setDraft(saved.content)
      onDirtyChange(false)
      // The list shows titles, and the cached copy of this document is now outdated.
      refresh('documents', `document:${document.name}`)
      return { status: 'saved', error: null }
    } catch (error) {
      return { status: 'error', error }
    }
  }, initialSaveState)

  // The preview renders the deferred draft, so typing stays responsive on long documents.
  const previewText = useDeferredValue(draft)
  const isPreviewStale = previewText !== draft
  const isDirty = draft !== optimisticSaved

  const updateDraft = (value) => {
    setDraft(value)
    onDirtyChange(value !== savedContent)
  }

  return (
    <form className="editor-pane" action={saveAction} aria-labelledby="editor-heading">
      <div className="editor-toolbar">
        <div className="editor-title">
          <h2 id="editor-heading" className="file-name">
            {document.file_path}
          </h2>
          {isDirty ? <span className="dirty">Unsaved changes</span> : null}
        </div>
        <div className="toolbar-actions">
          <button type="button" disabled={!isDirty || isSaving} onClick={() => updateDraft(savedContent)}>
            Revert
          </button>
          <SubmitButton pendingLabel="Saving…" disabled={!isDirty}>
            Save
          </SubmitButton>
        </div>
      </div>

      {saveState.status === 'error' && !isSaving ? <Alert variant="error">{saveState.error.message}</Alert> : null}
      {saveState.status === 'saved' && !isDirty && !isSaving ? (
        <Alert variant="success">Saved and re-indexed. Search now uses the new version.</Alert>
      ) : null}

      <div className="editor">
        <label className="editor-column">
          <span className="section-label">Markdown</span>
          <textarea
            name="content"
            value={draft}
            onChange={(event) => updateDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 's' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                if (isDirty && !isSaving) event.currentTarget.form.requestSubmit()
              }
            }}
            spellCheck={false}
          />
        </label>
        <div className="editor-column">
          <span className="section-label" id="preview-label">
            Preview
          </span>
          <div className="preview" role="region" aria-labelledby="preview-label">
            <Markdown className={isPreviewStale ? 'markdown preview-stale' : 'markdown'}>{previewText}</Markdown>
          </div>
        </div>
      </div>
      <p className="hint">
        Saving checks the format (a ### METHOD /path heading, Description, Parameters, Response and a valid JSON block)
        and re-indexes the document for search. Shortcut: Cmd/Ctrl+S.
      </p>
    </form>
  )
}
