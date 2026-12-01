import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'

// remark-breaks keeps single line breaks, so Description / Parameters / Response stay on separate lines.

export default function Markdown({ children }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{children || ''}</ReactMarkdown>
    </div>
  )
}
