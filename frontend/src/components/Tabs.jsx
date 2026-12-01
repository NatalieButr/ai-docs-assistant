import { useRef } from 'react'
import Icon from './Icon.jsx'
import { panelId, tabId } from './tabIds.js'

/**
 * Accessible tab list (WAI-ARIA tabs pattern): arrow keys, Home and End move between tabs.
 * Panels are rendered by the caller with ids from tabIds.js. Looks like a segmented control.
 */
export default function Tabs({ tabs, activeId, onChange, label }) {
  const listRef = useRef(null)

  const focusTab = (index) => {
    const next = tabs[(index + tabs.length) % tabs.length]
    onChange(next.id)
    listRef.current?.querySelector(`#${tabId(next.id)}`)?.focus()
  }

  const onKeyDown = (event) => {
    const index = tabs.findIndex((tab) => tab.id === activeId)
    const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }
    if (event.key in moves) {
      event.preventDefault()
      focusTab(moves[event.key])
    }
  }

  return (
    <div className="tabs" role="tablist" aria-label={label} ref={listRef} onKeyDown={onKeyDown}>
      {tabs.map(({ id, label: tabLabel }) => {
        const selected = id === activeId
        return (
          <button
            key={id}
            id={tabId(id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(id)}
            tabIndex={selected ? 0 : -1}
            className="tab"
            onClick={() => onChange(id)}
          >
            <Icon name={id} />
            <span className="tab-label">{tabLabel}</span>
          </button>
        )
      })}
    </div>
  )
}
