import { useCallback, useEffect, useState } from 'react'

export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    try { setState({ data: await fn(), error: '', loading: false }) }
    catch (e) { setState((s) => ({ ...s, error: e.message, loading: false })) }
  }, deps)
  useEffect(() => { run() }, [run])
  return { ...state, reload: run }
}

export function useFlash() {
  const [flash, setFlash] = useState(null)
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 5000)
    return () => clearTimeout(t)
  }, [flash])
  return [flash, (kind, text) => setFlash({ kind, text })]
}

export function Flash({ flash }) {
  if (!flash) return null
  return <div className={`flash ${flash.kind}`} role="status">{flash.text}</div>
}

export const Loading = () => <p className="muted pad">Loading…</p>
export const ErrorBox = ({ children }) => children ? <div className="flash error" role="alert">{children}</div> : null
export const Empty = ({ children }) => <div className="empty">{children}</div>

export function PageHead({ title, sub, children }) {
  return (
    <div className="pagehead">
      <div>
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="pagehead-actions">{children}</div>}
    </div>
  )
}

export function Badge({ value }) {
  const label = { applied: 'Applied', shortlisted: 'Shortlisted', rejected: 'Rejected', open: 'Open', closed: 'Closed', pending: 'Pending', approved: 'Approved' }[value] || value
  return <span className={`badge b-${value}`}>{label}</span>
}

export function Chips({ items, mark }) {
  if (!items?.length) return null
  return (
    <ul className="chips">
      {items.map((s) => <li key={s.id} className={mark?.has(s.id) ? 'hit' : ''}>{s.name}</li>)}
    </ul>
  )
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="ghost icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  )
}

export function SkillPicker({ all, selected, onChange }) {
  const set = new Set(selected)
  const toggle = (id) => {
    const next = new Set(set)
    next.has(id) ? next.delete(id) : next.add(id)
    onChange([...next])
  }
  if (!all.length) return <p className="muted">No skills available yet.</p>
  return (
    <div className="picker" role="group" aria-label="Skills">
      {all.map((s) => (
        <button type="button" key={s.id} className={`pick ${set.has(s.id) ? 'on' : ''}`} aria-pressed={set.has(s.id)} onClick={() => toggle(s.id)}>
          {set.has(s.id) ? '✓ ' : ''}{s.name}
        </button>
      ))}
    </div>
  )
}

export const fmtDate = (s) => {
  if (!s) return ''
  const d = new Date(String(s).replace(' ', 'T'))
  return isNaN(d) ? s : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
export const resumeUrl = (p) => (p ? `/${String(p).replace(/^\/+/, '')}` : null)
