import { useRef } from 'react'
import styles from './Tabs.module.css'

/** tabs: [{ id, label, icon }]. Arrow keys move between them. The panels are drawn by TabPanel. */
export function Tabs({ label, tabs, active, onPick }) {
  const list = useRef(null)
  const move = e => {
    const rtl = getComputedStyle(list.current).direction === 'rtl' ? -1 : 1
    const step = { ArrowRight: rtl, ArrowLeft: -rtl }[e.key]
    if (!step) return
    e.preventDefault()
    const next = tabs[(tabs.findIndex(x => x.id === active) + step + tabs.length) % tabs.length].id
    onPick(next)
    list.current.querySelector(`#tab-${next}`)?.focus()
  }
  return (
    <div ref={list} role="tablist" aria-label={label} className={styles.tabs} onKeyDown={move}>
      {tabs.map(({ id, label: name, icon: Icon }) => (
        <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={id === active} aria-controls={`panel-${id}`} tabIndex={id === active ? 0 : -1} className={styles.tab} onClick={() => onPick(id)}>
          <Icon size={18} aria-hidden="true" /> {name}
        </button>
      ))}
    </div>
  )
}

/** Panels stay in the page while hidden, so that nothing typed in them is lost. */
export const TabPanel = ({ id, active, children }) => <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={id !== active}>{children}</div>
