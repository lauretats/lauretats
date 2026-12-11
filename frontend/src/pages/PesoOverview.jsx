import { useState } from 'react'
import { api, EP } from '../api.js'
import { Badge, Chips, Empty, ErrorBox, Loading, PageHead, fmtDate, useLoad } from '../ui.jsx'

export default function PesoOverview() {
  const [tab, setTab] = useState('jobs')
  const jobs = useLoad(() => api.get(EP.jobs))
  const apps = useLoad(() => api.get(EP.applications))
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const match = (...xs) => !t || xs.join(' ').toLowerCase().includes(t)

  const J = (jobs.data?.job_postings || []).filter((j) => match(j.title, j.company_name))
  const A = (apps.data?.applications || []).filter((a) => match(a.full_name, a.job_title, a.company_name, a.email))

  return (
    <>
      <PageHead title="All postings & applications" sub="Read-only view across every employer.">
        <input className="search" type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageHead>
      <div className="seg" role="tablist">
        <button className={tab === 'jobs' ? 'on' : ''} onClick={() => setTab('jobs')}>Job postings {jobs.data ? J.length : ''}</button>
        <button className={tab === 'apps' ? 'on' : ''} onClick={() => setTab('apps')}>Applications {apps.data ? A.length : ''}</button>
      </div>
      <ErrorBox>{jobs.error || apps.error}</ErrorBox>
      {tab === 'jobs' ? (
        jobs.loading ? <Loading /> : J.length === 0 ? <Empty>No postings.</Empty> : (
          <div className="stack">
            {J.map((j) => (
              <article key={j.id} className="card">
                <div className="between"><h3>{j.title}</h3><Badge value={j.status} /></div>
                <div className="muted small">{j.company_name} · {j.slots} slot{j.slots > 1 ? 's' : ''} · {fmtDate(j.created_at)}</div>
                <p className="clamp">{j.description}</p>
                <Chips items={j.skills} />
              </article>
            ))}
          </div>
        )
      ) : (
        apps.loading ? <Loading /> : A.length === 0 ? <Empty>No applications.</Empty> : (
          <div className="tablewrap">
            <table>
              <thead><tr><th>Applicant</th><th>Job</th><th>Company</th><th>Status</th><th>Applied</th></tr></thead>
              <tbody>
                {A.map((a) => (
                  <tr key={a.id}>
                    <td data-l="Applicant"><b>{a.full_name}</b><br /><span className="muted small">{a.email}</span></td>
                    <td data-l="Job">{a.job_title}</td>
                    <td data-l="Company">{a.company_name}</td>
                    <td data-l="Status"><Badge value={a.status} /></td>
                    <td data-l="Applied">{fmtDate(a.applied_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </>
  )
}
