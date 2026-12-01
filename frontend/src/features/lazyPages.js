import { lazy } from 'react'

// Search is the landing tab and ships in the main chunk. The other tabs are split into their own chunks,
// so the first paint only parses what Search needs. The App renders them in hidden <Activity> boundaries,
// which React pre-renders at low priority right after, so they are ready before the user opens them.
export const GeneratePage = lazy(() => import('./generate/GeneratePage.jsx'))
export const DocumentsPage = lazy(() => import('./documents/DocumentsPage.jsx'))
export const HistoryPage = lazy(() => import('./history/HistoryPage.jsx'))
