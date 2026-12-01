import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

// remark-breaks keeps single line breaks, so Description / Parameters / Response stay on separate lines.
const plugins = [remarkGfm, remarkBreaks]

/**
 * Renders Markdown as React elements (no raw HTML), so LLM output cannot inject markup.
 * Memoized so a deferred preview can skip re-rendering until its text actually changes.
 */
function MarkdownRenderer({ children }) {
  return <ReactMarkdown remarkPlugins={plugins}>{children ?? ''}</ReactMarkdown>
}

export default memo(MarkdownRenderer)
