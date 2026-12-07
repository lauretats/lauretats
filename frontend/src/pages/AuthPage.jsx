import { useState } from 'react'
import { api, EP } from '../api.js'
import { ErrorBox, Field } from '../ui.jsx'

const blank = { email: '', password: '', full_name: '', contact_number: '', address: '', education: '', company_name: '', contact_person: '' }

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
      </section>
    </div>
  )
}
