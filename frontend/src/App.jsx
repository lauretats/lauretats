import { useCallback, useEffect, useState } from 'react'
import { api, EP, setUnauthorizedHandler } from './api.js'
import AuthPage from './pages/AuthPage.jsx'
import ApplicantJobs from './pages/ApplicantJobs.jsx'
import ApplicantApplications from './pages/ApplicantApplications.jsx'
import ApplicantProfile from './pages/ApplicantProfile.jsx'
import EmployerJobs from './pages/EmployerJobs.jsx'
import EmployerApplicants from './pages/EmployerApplicants.jsx'
import EmployerCompany from './pages/EmployerCompany.jsx'
import PesoReports from './pages/PesoReports.jsx'
import PesoEmployers from './pages/PesoEmployers.jsx'
import PesoOverview from './pages/PesoOverview.jsx'

const isStaging = window.location.hostname.includes('-dev.')

// Pages per role: [key, label, icon, component]
const MENU = {
  applicant: [
    ['jobs', 'Jobs', '🔎', ApplicantJobs],
    ['applications', 'My applications', '📨', ApplicantApplications],
    ['profile', 'Profile', '👤', ApplicantProfile],
  ],
  employer: [
    ['jobs', 'My jobs', '💼', EmployerJobs],
    ['applicants', 'Applicants', '⭐', EmployerApplicants],
    ['company', 'Company', '🏢', EmployerCompany],
  ],
  peso: [
    ['reports', 'Reports', '📊', PesoReports],
    ['employers', 'Employers', '✅', PesoEmployers],
    ['overview', 'Postings', '📋', PesoOverview],
  ],
}
const ROLE_LABEL = { applicant: 'Applicant', employer: 'Employer', peso: 'PESO staff' }

function readHash() {
  const [page, qs] = window.location.hash.replace(/^#\/?/, '').split('?')
  return { page: page || '', params: Object.fromEntries(new URLSearchParams(qs || '')) }
}

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = checking, null = logged out
  const [route, setRoute] = useState(readHash)

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api.get(EP.auth).then((r) => setUser(r.user)).catch(() => setUser(null))
  }, [])

  useEffect(() => {
    const h = () => setRoute(readHash())
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])

  const go = useCallback((page, params = {}) => {
    const qs = new URLSearchParams(params).toString()
    window.location.hash = `/${page}${qs ? `?${qs}` : ''}`
  }, [])

  async function logout() {
    try { await api.post(EP.auth, { action: 'logout' }) } catch { /* session already gone */ }
    window.location.hash = ''
    setUser(null)
  }

  if (user === undefined) return <div className="splash">Loading…</div>
  if (user === null) return <>{isStaging && <Staging />}<AuthPage onLogin={(u) => { window.location.hash = ''; setUser(u) }} /></>

  const menu = MENU[user.role] || []
  const active = menu.find((m) => m[0] === route.page) || menu[0]
  const Page = active[3]

  return (
    <div className="shell">
      {isStaging && <Staging />}
      <header className="topbar">
        <div className="brand"><span className="logo">T</span> TrabahoLumina</div>
        <nav className="nav" aria-label="Main">
          {menu.map(([key, label, icon]) => (
            <button key={key} className={`navbtn ${key === active[0] ? 'on' : ''}`} aria-current={key === active[0] ? 'page' : undefined} onClick={() => go(key)}>
              <span className="ico" aria-hidden>{icon}</span><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="who">
          <div className="who-text"><b>{ROLE_LABEL[user.role]}</b><span className="muted small">{user.email}</span></div>
          <button className="ghost" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="content" key={active[0]}>
        <Page go={go} params={route.params} user={user} />
      </main>
    </div>
  )
}

const Staging = () => <div className="staging">STAGING: this is your dev branch, not the released version</div>
