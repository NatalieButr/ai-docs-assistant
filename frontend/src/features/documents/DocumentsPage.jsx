import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import { useFetch } from '../../hooks/useFetch.js'
import DocumentEditor from './DocumentEditor.jsx'
import DocumentList from './DocumentList.jsx'

const listLoading = <p className="muted">Loading documents…</p>
const pickDocumentHint = <p className="muted">Pick a document to view and edit it.</p>

/**
 * @param {{ selected: string | null, onSelect: (name: string) => void, onDirtyChange: (dirty: boolean) => void }} props
 * The App shows this page inside <Activity>, so the list reloads every time the tab is opened, and after a save.
 */
export default function DocumentsPage({ selected, onSelect, onDirtyChange }) {
  const list = useFetch('documents', api.listDocuments)
  const doc = useFetch(selected ? `document:${selected}` : null, (signal) => api.getDocument(selected, signal))

  let editor
  if (!selected) editor = pickDocumentHint
  else if (doc.isLoading) editor = <p className="muted">Loading {selected}.md…</p>
  else if (doc.error) editor = <Alert variant="error">{doc.error.message}</Alert>
  else if (doc.data)
    editor = (
      <DocumentEditor
        key={doc.data.file_path}
        document={doc.data}
        onDirtyChange={onDirtyChange}
        onSaved={list.reload}
      />
    )

  return (
    <div className="documents">
      <div>
        {list.error ? <Alert variant="error">{list.error.message}</Alert> : null}
        {list.isLoading && !list.data ? listLoading : null}
        {list.data ? <DocumentList documents={list.data} selected={selected} onSelect={onSelect} /> : null}
      </div>
      <div className="editor-slot">{editor}</div>
    </div>
  )
}
