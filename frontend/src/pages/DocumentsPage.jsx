import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Markdown from '../Markdown.jsx'

export default function DocumentsPage({ selected, onSelect }) {
  const [documents, setDocuments] = useState([])
  const [listError, setListError] = useState(null)
  const [doc, setDoc] = useState(null)
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  const loadList = useCallback(() => {
    api.listDocuments().then(setDocuments).catch((err) => setListError(err.message))
  }, [])

  useEffect(loadList, [loadList])

  useEffect(() => {
    if (!selected) return
    setStatus(null)
    api.getDocument(selected)
      .then((data) => {
        setDoc(data)
        setDraft(data.content)
      })
      .catch((err) => {
        setDoc(null)
        setStatus({ type: 'error', text: err.message })
      })
  }, [selected])

  const dirty = doc !== null && draft !== doc.content

  const select = (name) => {
    if (dirty && !window.confirm('Discard unsaved changes?')) return
    onSelect(name)
  }

  const save = async () => {
    setSaving(true)
    setStatus(null)
    try {
      const saved = await api.saveDocument(doc.name, draft)
      setDoc(saved)
      setDraft(saved.content)
      setStatus({ type: 'success', text: 'Saved and re-indexed. Search now uses the new version.' })
      loadList()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="documents">
      <aside className="doc-list">
        <h2>Knowledge base</h2>
        {listError && <p className="alert error">{listError}</p>}
        <ul>
          {documents.map((item) => (
            <li key={item.name}>
              <button
                className={item.name === selected ? 'doc-item active' : 'doc-item'}
                onClick={() => select(item.name)}
              >
                <span className="doc-title">{item.title || item.name}</span>
                <span className="doc-name">{item.name}.md</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="editor-pane">
        {!doc && !status && <p className="empty">Pick a document to view and edit it.</p>}
        {status && <p className={`alert ${status.type}`}>{status.text}</p>}
        {doc && (
          <>
            <div className="editor-toolbar">
              <span className="file">{doc.file_path}{dirty && ' · unsaved changes'}</span>
              <div className="toolbar-actions">
                <button disabled={!dirty || saving} onClick={() => setDraft(doc.content)}>Revert</button>
                <button className="primary" disabled={!dirty || saving} onClick={save}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
            <div className="editor">
              <textarea
                aria-label="Markdown source"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 's' && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault()
                    if (dirty && !saving) save()
                  }
                }}
                spellCheck={false}
              />
              <div className="preview" aria-label="Preview">
                <Markdown>{draft}</Markdown>
              </div>
            </div>
            <p className="hint">
              Saving checks the format (### METHOD /path heading, Description, Parameters, Response and a valid JSON
              block) and re-indexes the document for search.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
