import { useMemo, useState } from 'react'
import { api, EP } from '../api.js'
import { Chips, Empty, ErrorBox, Flash, Loading, PageHead, useFlash, useLoad } from '../ui.jsx'

export default function ApplicantJobs({ go }) {
  const jobs = useLoad(() => api.get(EP.jobs))
  const apps = useLoad(() => api.get(EP.applications))
  const me = useLoad(() => api.get(EP.applicants))
  const [flash, say] = useFlash()
  const [q, setQ] = useState('')
  const [busyId, setBusyId] = useState(0)

  const appliedIds = useMemo(() => new Set((apps.data?.applications || []).map((a) => a.job_id)), [apps.data])
  const mySkills = useMemo(() => new Set((me.data?.applicant?.skills || []).map((s) => s.id)), [me.data])

  const list = (jobs.data?.job_postings || []).filter((j) => {
    const t = q.trim().toLowerCase()
    return !t || [j.title, j.company_name, j.description, ...(j.skills || []).map((s) => s.name)].join(' ').toLowerCase().includes(t)
  })

  async function apply(job) {
    setBusyId(job.id)
    try {
      await api.post(EP.applications, { job_id: job.id })
      say('ok', `Applied to ${job.title}. Good luck!`)
      apps.reload()
    } catch (e) { say('error', e.message); apps.reload() }
    finally { setBusyId(0) }
  }

  return (
    <>
      <PageHead title="Open jobs" sub="Apply to as many as you like. Your profile goes with every application.">
        <input className="search" type="search" placeholder="Search title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageHead>
      <Flash flash={flash} />
      <ErrorBox>{jobs.error}</ErrorBox>
      {me.error && <div className="flash warn">{me.error} <button className="link" onClick={() => go('profile')}>Open profile</button></div>}
      {jobs.loading ? <Loading /> : list.length === 0 ? <Empty>No open jobs match.</Empty> : (
        <div className="grid">
          {list.map((j) => {
            const applied = appliedIds.has(j.id)
            const match = (j.skills || []).filter((s) => mySkills.has(s.id)).length
            return (
              <article key={j.id} className="card">
                <header>
                  <h3>{j.title}</h3>
                  <div className="muted">{j.company_name}</div>
                </header>
                <p className="clamp">{j.description}</p>
                <Chips items={j.skills} mark={mySkills} />
                <footer>
                  <span className="muted small">
                    {j.slots} slot{j.slots > 1 ? 's' : ''}
                    {j.skills?.length > 0 && ` · You match ${match}/${j.skills.length} skills`}
                  </span>
                  {applied
                    ? <button className="ghost" onClick={() => go('applications')}>✓ Applied</button>
                    : <button disabled={busyId === j.id} onClick={() => apply(j)}>{busyId === j.id ? 'Applying…' : 'Apply'}</button>}
                </footer>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

