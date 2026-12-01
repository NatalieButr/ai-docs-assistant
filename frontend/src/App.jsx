import { useEffect, useState } from 'react'
import { api } from './api.js'
import SearchPage from './pages/SearchPage.jsx'
import GeneratePage from './pages/GeneratePage.jsx'
import DocumentsPage from './pages/DocumentsPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'

const TABS = [
  { id: 'search', label: 'Search' },
  { id: 'generate', label: 'Generate' },
  { id: 'documents', label: 'Documents' },
  { id: 'history', label: 'History' },
]

function HealthBadge() {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    api.health()
      .then(setHealth)
      .catch((error) => setHealth(error.data || { status: 'unreachable', checks: {} }))
  }, [])

  if (!health) return <span className="health">Checking services…</span>
  const failed = Object.entries(health.checks || {}).filter(([, ok]) => !ok).map(([name]) => name)
  const title = failed.length ? `Failing: ${failed.join(', ')}` : 'All checks pass'
  return (
    <span className={`health health-${health.status}`} title={title}>
      <span className="dot" /> {health.status}
    </span>
  )
}

export default function App() {
  const [tab, setTab] = useState('search')
  const [openDoc, setOpenDoc] = useState(null)

  // Lets search, generate and history results jump straight into the editor.
  const editDocument = (name) => {
    setOpenDoc(name)
    setTab('documents')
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

      <nav className="tabs" role="tablist">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'search' && <SearchPage onEdit={editDocument} />}
        {tab === 'generate' && <GeneratePage onEdit={editDocument} />}
        {tab === 'documents' && <DocumentsPage selected={openDoc} onSelect={setOpenDoc} />}
        {tab === 'history' && <HistoryPage />}
      </main>
    </div>
  )
}
