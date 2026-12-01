import { Suspense, use } from 'react'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import ErrorBoundary from '../../components/ErrorBoundary.jsx'
import { invalidate } from '../../data/cache.js'
import { useData } from '../../data/dataContext.js'
import { documentResource, documentsResource } from '../../data/resources.js'
import DocumentEditor from './DocumentEditor.jsx'
import DocumentList from './DocumentList.jsx'

const listLoading = <p className="muted">Loading documents…</p>
const pickDocumentHint = <p className="muted">Pick a document to view and edit it.</p>

function DocumentListSection({ selected, onSelect }) {
  useData() // re-render with a fresh promise after refresh('documents')
  const documents = use(documentsResource())
  return <DocumentList documents={documents} selected={selected} onSelect={onSelect} />
}

function EditorSection({ name, onDirtyChange }) {
  useData()
  const document = use(documentResource(name))
  return <DocumentEditor key={document.file_path} document={document} onDirtyChange={onDirtyChange} />
}

/**
 * Knowledge base list and editor, both read with use() under Suspense.
 * The App switches `selected` inside a transition, so the current document stays on screen
 * until the next one has loaded.
 *
 * @param {{ selected: string | null, onSelect: (name: string) => void, onDirtyChange: (dirty: boolean) => void }} props
 */
export default function DocumentsPage({ selected, onSelect, onDirtyChange }) {
  return (
    <div className="documents">
      <div>
        <ErrorBoundary onReset={() => invalidate('documents')} fallback={ErrorAlert}>
          <Suspense fallback={listLoading}>
            <DocumentListSection selected={selected} onSelect={onSelect} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className="editor-slot">
        {selected ? (
          <ErrorBoundary resetKey={selected} onReset={() => invalidate(`document:${selected}`)} fallback={ErrorAlert}>
            <Suspense fallback={<p className="muted">Loading {selected}.md…</p>}>
              <EditorSection name={selected} onDirtyChange={onDirtyChange} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          pickDocumentHint
        )}
      </div>
    </div>
  )
}
