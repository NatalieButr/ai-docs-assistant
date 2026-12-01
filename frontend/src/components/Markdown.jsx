import { lazy, Suspense } from 'react'
import { loadMarkdownRenderer } from './markdownLoader.js'

const MarkdownRenderer = lazy(loadMarkdownRenderer)

/** Markdown view. Shows the raw text until the renderer chunk has loaded. */
export default function Markdown({ children, className = 'markdown' }) {
  return (
    <div className={className}>
      <Suspense fallback={<pre className="markdown-fallback">{children}</pre>}>
        <MarkdownRenderer>{children}</MarkdownRenderer>
      </Suspense>
    </div>
  )
}
