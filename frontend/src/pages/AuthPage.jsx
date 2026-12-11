import { useState } from 'react'
import { api, EP } from '../api.js'
import { ErrorBox, Field } from '../ui.jsx'

const blank = { email: '', password: '', full_name: '', contact_number: '', address: '', education: '', company_name: '', contact_person: '' }

// DEMO ACCOUNTS shown under the log in form.
// These must exist in database.sql (with this password hashed using password_hash()).
// Edit the emails / password / role names to match the users you seeded.
const DEMO_PASSWORD = 'demo1234'
const DEMO_ACCOUNTS = [
  { role: 'PESO admin', email: 'peso.admin@stalumina.gov.ph', desc: 'Reports, approvals, all postings' },
  { role: 'Employer', email: 'employer.demo@stalumina.gov.ph', desc: 'Post jobs, shortlist applicants' },
  { role: 'Applicant', email: 'applicant.demo@stalumina.gov.ph', desc: 'Reports, approvals, all postings' },
]

// Styles for the demo panel live here so it looks right without touching your stylesheet.
const DEMO_CSS = `
.auth-card .demo { display: block; margin-top: 28px; padding-top: 20px; border-top: 1px solid rgba(0,0,0,.12); text-align: left; }
.auth-card .demo-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.auth-card .demo-head h3 { margin: 0; font-size: 12.5px; text-transform: uppercase; letter-spacing: .08em; opacity: .7; }
.auth-card .demo code { background: rgba(31,111,92,.12); color: #1f6f5c; padding: 1px 6px; border-radius: 6px; font-size: 12px; }
.auth-card .demo-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.auth-card .demo-item { display: flex; align-items: stretch; gap: 8px; margin: 0; padding: 0; }

/* Reset anything a global button rule may have applied, then restyle */
.auth-card .demo button {
  width: auto; height: auto; min-height: 0; margin: 0; box-shadow: none; text-transform: none;
  font: inherit; letter-spacing: normal; line-height: 1.3; cursor: pointer;
}
.auth-card .demo .demo-fill {
  flex: 1 1 auto; min-width: 0; display: flex; align-items: center; justify-content: flex-start; gap: 12px;
  padding: 10px 12px; text-align: left;
  background: #ffffff; color: #14201c; border: 1px solid rgba(0,0,0,.15); border-radius: 12px;
  transition: border-color .15s, box-shadow .15s;
}
.auth-card .demo .demo-fill:hover { background: #ffffff; border-color: #1f6f5c; box-shadow: 0 4px 14px rgba(0,0,0,.08); }
.auth-card .demo .demo-avatar {
  width: 34px; height: 34px; flex: none; display: grid; place-items: center; border-radius: 50%;
  background: linear-gradient(135deg, #2c9477, #1f6f5c); color: #fff; font-weight: 700; font-size: 14px;
}
.auth-card .demo .demo-info { display: flex; flex-direction: column; min-width: 0; }
.auth-card .demo .demo-info strong { font-size: 14px; }
.auth-card .demo .demo-info .small { font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.auth-card .demo .demo-use {
  flex: 0 0 auto; padding: 0 18px; font-weight: 700; font-size: 13px; border-radius: 12px;
  border: 1px solid #1f6f5c; background: rgba(31,111,92,.1); color: #1f6f5c;
}
.auth-card .demo .demo-use:hover:not(:disabled) { background: #1f6f5c; color: #fff; }
.auth-card .demo .demo-use:disabled { opacity: .5; cursor: not-allowed; }
.auth-card .demo-tip { text-align: center; margin: 12px 0 0; }
`

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login') // login | applicant | employer
  const [f, setF] = useState(blank)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function switchMode(m) { setMode(m); setError(''); setDone('') }

  async function login(email, password) {
    const r = await api.post(EP.auth, { action: 'login', email, password })
    onLogin(r.user)
  }

  function fillDemo(a) {
    setF({ ...f, email: a.email, password: DEMO_PASSWORD })
    setError('')
  }

  async function useDemo(a) {
    setError(''); setBusy(true)
    try { await login(a.email, DEMO_PASSWORD) }
    catch (err) { setError(err.message); setBusy(false) }
  }

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      if (mode === 'login') {
        await login(f.email.trim(), f.password)
      } else if (mode === 'applicant') {
        await api.post(EP.users, { role: 'applicant', email: f.email, password: f.password, full_name: f.full_name, contact_number: f.contact_number, address: f.address, education: f.education })
        await login(f.email.trim(), f.password)
      } else {
        const r = await api.post(EP.users, { role: 'employer', email: f.email, password: f.password, company_name: f.company_name, contact_person: f.contact_person, contact_number: f.contact_number })
        setDone(r.message)
        setF(blank)
      }
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="brand big"><span className="logo">T</span> TrabahoLumina</div>
        <h1>One profile.<br />Every employer at the job fair.</h1>
        <p>Applicants fill in their details once. Employers shortlist online. PESO staff see the whole picture.</p>
        <ul className="hero-points">
          <li>Skills and resume in one place</li>
          <li>Apply to any open job with a tap</li>
          <li>Employers shortlist and leave remarks</li>
        </ul>
      </section>

      <section className="auth-card">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>Log in</button>
          <button role="tab" aria-selected={mode === 'applicant'} className={mode === 'applicant' ? 'on' : ''} onClick={() => switchMode('applicant')}>I'm an applicant</button>
          <button role="tab" aria-selected={mode === 'employer'} className={mode === 'employer' ? 'on' : ''} onClick={() => switchMode('employer')}>I'm an employer</button>
        </div>

        {done ? (
          <div className="done">
            <div className="flash ok">{done}</div>
            <p className="muted">You can log in once PESO staff approve your account.</p>
            <button onClick={() => switchMode('login')}>Back to log in</button>
          </div>
        ) : (
          <form onSubmit={submit} className="form">
            <h2>{mode === 'login' ? 'Welcome back' : mode === 'applicant' ? 'Create your applicant profile' : 'Register your company'}</h2>
            {mode === 'employer' && <p className="muted small">New employer accounts need PESO approval before they can log in.</p>}
            <ErrorBox>{error}</ErrorBox>

            {mode === 'applicant' && <Field label="Full name"><input required value={f.full_name} onChange={set('full_name')} autoComplete="name" /></Field>}
            {mode === 'employer' && <>
              <Field label="Company name"><input required value={f.company_name} onChange={set('company_name')} autoComplete="organization" /></Field>
              <Field label="Contact person"><input required value={f.contact_person} onChange={set('contact_person')} autoComplete="name" /></Field>
            </>}

            <Field label="Email"><input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></Field>
            <Field label="Password" hint={mode !== 'login' ? 'At least 6 characters' : undefined}>
              <input type="password" required minLength={mode === 'login' ? undefined : 6} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </Field>

            {mode !== 'login' && <Field label="Contact number"><input required value={f.contact_number} onChange={set('contact_number')} inputMode="tel" autoComplete="tel" /></Field>}
            {mode === 'applicant' && <>
              <Field label="Address"><textarea required rows={2} value={f.address} onChange={set('address')} autoComplete="street-address" /></Field>
              <Field label="Education" hint="Highest level reached, e.g. BSIT, Senior High School"><input required value={f.education} onChange={set('education')} /></Field>
            </>}

            <button disabled={busy} className="block">{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'applicant' ? 'Create account' : 'Submit for approval'}</button>
          </form>
        )}

        {mode === 'login' && !done && (
          <div className="demo">
            <style>{DEMO_CSS}</style>
            <div className="demo-head">
              <h3>Demo accounts</h3>
              <span className="muted small">Password for all: <code>{DEMO_PASSWORD}</code></span>
            </div>
            <ul className="demo-list">
              {DEMO_ACCOUNTS.map((a) => (
                <li key={a.email} className="demo-item">
                  <button type="button" className="demo-fill" onClick={() => fillDemo(a)} title="Click to fill the form">
                    <span className="demo-avatar" aria-hidden="true">{a.role.charAt(0)}</span>
                    <span className="demo-info">
                      <strong>{a.role}</strong>
                      <span className="muted small">{a.email}</span>
                    </span>
                  </button>
                  <button type="button" className="demo-use" disabled={busy} onClick={() => useDemo(a)}>Use</button>
                </li>
              ))}
            </ul>
            <p className="muted small demo-tip">Click an account to fill the form, or press <b>Use</b> to log in instantly.</p>
          </div>
        )}
      </section>
    </div>
  )
}