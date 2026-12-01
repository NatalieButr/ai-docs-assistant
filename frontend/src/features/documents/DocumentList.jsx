export default function DocumentList({ documents, selected, onSelect }) {
  return (
    <nav className="doc-list" aria-labelledby="doc-list-heading">
      <h2 id="doc-list-heading" className="section-label">
        Knowledge base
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
              <span className="doc-title">{item.title || item.name}</span>
              <span className="doc-name">{item.name}.md</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
