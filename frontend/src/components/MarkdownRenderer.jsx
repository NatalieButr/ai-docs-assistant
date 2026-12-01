import { Children, memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import Endpoint from './Endpoint.jsx'
import { parseEndpoint } from './endpoint.js'

// remark-breaks keeps single line breaks, so Description / Parameters / Response stay on separate lines.
const plugins = [remarkGfm, remarkBreaks]

// The doc format starts with "### METHOD /path": render it with the same method chip as the rest of the UI.
function Heading3({ children }) {
  const text = Children.toArray(children).join('')
  return <h3 className="doc-heading">{parseEndpoint(text) ? <Endpoint title={text} /> : children}</h3>
}

const components = { h3: Heading3 }

/**
 * Renders Markdown as React elements (no raw HTML), so LLM output cannot inject markup.
 * Memoized so a deferred preview can skip re-rendering until its text actually changes.
 */
function MarkdownRenderer({ children }) {
  return (
    <ReactMarkdown remarkPlugins={plugins} components={components}>
      {children ?? ''}
    </ReactMarkdown>
  )
}

export default memo(MarkdownRenderer)
