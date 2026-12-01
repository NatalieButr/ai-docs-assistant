import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

// remark-breaks keeps single line breaks, so Description / Parameters / Response stay on separate lines.
const plugins = [remarkGfm, remarkBreaks]

/** Renders Markdown as React elements (no raw HTML), so LLM output cannot inject markup. */
export default function Markdown({ children }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={plugins}>{children ?? ''}</ReactMarkdown>
    </div>
  )
}
