import Endpoint from '../../components/Endpoint.jsx'

export default function DocumentList({ documents, selected, onSelect }) {
  return (
    <nav className="doc-list" aria-labelledby="doc-list-heading">
      <h2 id="doc-list-heading" className="section-label">
        Knowledge base <span className="count">{documents.length}</span>
      </h2>
      <ul>
        {documents.map((item) => (
          <li key={item.name}>
            <button
              type="button"
              className="doc-item"
              aria-current={item.name === selected ? 'true' : undefined}
              onClick={() => onSelect(item.name)}
            >
              <Endpoint title={item.title || item.name} /> <span className="doc-name">{item.name}.md</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
