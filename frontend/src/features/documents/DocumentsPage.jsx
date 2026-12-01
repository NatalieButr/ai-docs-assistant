import { api } from '../../api/client.js'
import Alert from '../../components/Alert.jsx'
import { useFetch } from '../../hooks/useFetch.js'
import DocumentEditor from './DocumentEditor.jsx'
import DocumentList from './DocumentList.jsx'

/**
 * @param {{ selected: string | null, onSelect: (name: string) => void, onDirtyChange: (dirty: boolean) => void, visit: number }} props
 * The list loads on the first visit to the tab and reloads on each new visit and after a save.
 */
export default function DocumentsPage({ selected, onSelect, onDirtyChange, visit }) {
  const list = useFetch(visit ? `documents:${visit}` : null, api.listDocuments)
  const doc = useFetch(selected ? `document:${selected}` : null, (signal) => api.getDocument(selected, signal))

  return (
    <div className="documents">
      <div>
        {list.error && <Alert variant="error">{list.error.message}</Alert>}
        {list.isLoading && !list.data && <p className="muted">Loading documents…</p>}
        {list.data && <DocumentList documents={list.data} selected={selected} onSelect={onSelect} />}
      </div>

      <div className="editor-slot">
        {!selected && <p className="muted">Pick a document to view and edit it.</p>}
        {selected && doc.isLoading && <p className="muted">Loading {selected}.md…</p>}
        {selected && !doc.isLoading && doc.error && <Alert variant="error">{doc.error.message}</Alert>}
        {selected && !doc.isLoading && !doc.error && doc.data && (
          <DocumentEditor
            key={doc.data.file_path}
            document={doc.data}
            onDirtyChange={onDirtyChange}
            onSaved={list.reload}
          />
        )}
      </div>
    </div>
  )
}
