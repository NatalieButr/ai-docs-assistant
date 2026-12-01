import { useDeferredValue, useState } from 'react'
import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import Markdown from '../../components/Markdown.jsx'
import { useRequest } from '../../hooks/useRequest.js'

/**
 * Markdown editor with live preview for one document.
 * Mount it with key={document.file_path} so switching documents starts from a clean state.
 */
export default function DocumentEditor({ document, onDirtyChange, onSaved }) {
  const [savedContent, setSavedContent] = useState(document.content)
  const [draft, setDraft] = useState(document.content)
  const [justSaved, setJustSaved] = useState(false)
  const save = useRequest(api.saveDocument)
  // The preview renders the deferred draft, so typing stays responsive on long documents.
  const previewText = useDeferredValue(draft)
  const isPreviewStale = previewText !== draft
  const isDirty = draft !== savedContent

  const updateDraft = (value) => {
    setDraft(value)
    setJustSaved(false)
    onDirtyChange(value !== savedContent)
  }

  const submit = async () => {
    if (!isDirty || save.isLoading) return
    const saved = await save.run(document.name, draft)
    if (!saved) return
    setSavedContent(saved.content)
    setDraft(saved.content)
    setJustSaved(true)
    onDirtyChange(false)
    onSaved()
  }

  return (
    <section className="editor-pane" aria-labelledby="editor-heading">
      <div className="editor-toolbar">
        <h2 id="editor-heading" className="mono">
          {document.file_path}
          {isDirty ? <span className="dirty"> · unsaved changes</span> : null}
        </h2>
        <div className="toolbar-actions">
          <button type="button" disabled={!isDirty || save.isLoading} onClick={() => updateDraft(savedContent)}>
            Revert
          </button>
          <button type="button" className="button-primary" disabled={!isDirty || save.isLoading} onClick={submit}>
            {save.isLoading ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {save.error ? <Alert variant="error">{save.error.message}</Alert> : null}
      {justSaved ? <Alert variant="success">Saved and re-indexed. Search now uses the new version.</Alert> : null}

      <div className="editor">
        <label className="editor-column">
          <span className="section-label">Markdown</span>
          <textarea
            value={draft}
            onChange={(event) => updateDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 's' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                submit()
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
    </section>
  )
}
