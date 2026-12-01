import { Activity, Suspense, useState, useTransition } from 'react'
import HealthBadge from './components/HealthBadge.jsx'
import { panelId, tabId } from './components/tabIds.js'
import Tabs from './components/Tabs.jsx'
import DataProvider from './data/DataProvider.jsx'
import { DocumentsPage, GeneratePage, HistoryPage } from './features/lazyPages.js'
import SearchPage from './features/search/SearchPage.jsx'
import { useBeforeUnload } from './hooks/useBeforeUnload.js'

const TABS = [
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
  { id: 'documents', label: 'Documents' },
  { id: 'history', label: 'History' },
]

const DISCARD_MESSAGE = 'You have unsaved changes in the open document. Discard them?'
const pageFallback = <p className="muted">Loading…</p>

export default function App() {
  const [activeTab, setActiveTab] = useState('search')
  const [openDoc, setOpenDoc] = useState(null)
  const [hasUnsavedDoc, setHasUnsavedDoc] = useState(false)
  // Opening a document is a transition: the current editor stays visible until the next document has loaded.
  const [, startTransition] = useTransition()

  // Lives here, not in the editor: a hidden tab's effects are paused, and the warning must hold on every tab.
  useBeforeUnload(hasUnsavedDoc)

  const selectDocument = (name) => {
    if (name === openDoc) return true
    if (hasUnsavedDoc && !window.confirm(DISCARD_MESSAGE)) return false
    setHasUnsavedDoc(false)
    startTransition(() => setOpenDoc(name))
    return true
  }

  // Search, generate and history results jump straight into the editor.
  const editDocument = (name) => {
    if (selectDocument(name)) setActiveTab('documents')
  }

  const panels = {
    search: <SearchPage onEdit={editDocument} />,
    generate: <GeneratePage onEdit={editDocument} />,
    documents: <DocumentsPage selected={openDoc} onSelect={selectDocument} onDirtyChange={setHasUnsavedDoc} />,
    history: <HistoryPage />,
  }

  return (
    <DataProvider>
      <div className="app">
        <header className="header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              {'{ }'}
            </span>
            <div>
              <h1>AI Docs Assistant</h1>
              <p className="subtitle">Local API documentation: write, check, find</p>
            </div>
          </div>
          <Tabs tabs={TABS} activeId={activeTab} onChange={setActiveTab} label="Sections" />
          <HealthBadge />
        </header>

        <main>
          {TABS.map(({ id }) => {
            const isActive = id === activeTab
            return (
              <section
                key={id}
                id={panelId(id)}
                role="tabpanel"
                aria-labelledby={tabId(id)}
                hidden={!isActive}
                tabIndex={0}
                className="panel"
              >
                {/*
                Activity keeps a hidden tab's state (search results, unsaved edits) and pauses its effects.
                Hidden tabs are pre-rendered at low priority, so their data is usually ready before they open.
              */}
                <Activity mode={isActive ? 'visible' : 'hidden'}>
                  <Suspense fallback={pageFallback}>{panels[id]}</Suspense>
                </Activity>
              </section>
            )
          })}
        </main>
      </div>
    </DataProvider>
  )
}
