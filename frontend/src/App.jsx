import { useState } from 'react'
import HealthBadge from './components/HealthBadge.jsx'
import { panelId, tabId } from './components/tabIds.js'
import Tabs from './components/Tabs.jsx'
import DocumentsPage from './features/documents/DocumentsPage.jsx'
import GeneratePage from './features/generate/GeneratePage.jsx'
import HistoryPage from './features/history/HistoryPage.jsx'
import SearchPage from './features/search/SearchPage.jsx'

const TABS = [
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
  { id: 'documents', label: 'Documents' },
  { id: 'history', label: 'History' },
]

const DISCARD_MESSAGE = 'You have unsaved changes in the open document. Discard them?'

export default function App() {
  const [activeTab, setActiveTab] = useState('search')
  // Counts how many times each tab was opened, so lists reload when the user comes back to them.
  const [visits, setVisits] = useState({})
  const [openDoc, setOpenDoc] = useState(null)
  const [hasUnsavedDoc, setHasUnsavedDoc] = useState(false)

  const switchTab = (id) => {
    if (id === activeTab) return
    setActiveTab(id)
    setVisits((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))
  }

  const selectDocument = (name) => {
    if (name === openDoc) return true
    if (hasUnsavedDoc && !window.confirm(DISCARD_MESSAGE)) return false
    setOpenDoc(name)
    setHasUnsavedDoc(false)
    return true
  }

  // Search, generate and history results jump straight into the editor.
  const editDocument = (name) => {
    if (selectDocument(name)) switchTab('documents')
  }

  // Panels stay mounted while hidden, so search results and unsaved edits survive tab switches.
  const panels = {
    search: <SearchPage onEdit={editDocument} />,
    generate: <GeneratePage onEdit={editDocument} />,
    documents: (
      <DocumentsPage
        selected={openDoc}
        onSelect={selectDocument}
        onDirtyChange={setHasUnsavedDoc}
        visit={visits.documents ?? 0}
      />
    ),
    history: <HistoryPage visit={visits.history ?? 0} />,
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>AI Docs Assistant</h1>
          <p className="subtitle">Generate, validate, find and edit API documentation locally.</p>
        </div>
        <HealthBadge />
      </header>

      <Tabs tabs={TABS} activeId={activeTab} onChange={switchTab} label="Sections" />

      <main>
        {TABS.map(({ id }) => (
          <section
            key={id}
            id={panelId(id)}
            role="tabpanel"
            aria-labelledby={tabId(id)}
            hidden={id !== activeTab}
            tabIndex={0}
            className="panel"
          >
            {panels[id]}
          </section>
        ))}
      </main>
    </div>
  )
}
