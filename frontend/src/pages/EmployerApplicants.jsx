import { useEffect, useState } from 'react'
import { api, EP } from '../api.js'
import { Badge, Empty, ErrorBox, Flash, Loading, PageHead, fmtDate, resumeUrl, useFlash, useLoad } from '../ui.jsx'

export default function EmployerApplicants({ params }) {
  const [jobId, setJobId] = useState(params?.job ? String(params.job) : '')
  const [status, setStatus] = useState('')
  const jobs = useLoad(() => api.get(EP.jobs))
  const apps = useLoad(() => api.get(jobId ? `${EP.applications}?job_id=${jobId}` : EP.applications), [jobId])
  const [flash, say] = useFlash()

  const list = (apps.data?.applications || []).filter((a) => !status || a.status === status)
  const all = apps.data?.applications || []
  const tally = (s) => all.filter((a) => a.status === s).length

  return (
    <>
      <PageHead title="Applicants" sub="Shortlist or reject, and leave remarks the applicant can read." />
      <Flash flash={flash} />
      <div className="filters">
        <select value={jobId} onChange={(e) => setJobId(e.target.value)} aria-label="Filter by job">
          <option value="">All my jobs</option>
          {(jobs.data?.job_postings || []).map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <div className="seg" role="group" aria-label="Filter by status">
          {[['', `All ${all.length}`], ['applied', `New ${tally('applied')}`], ['shortlisted', `Shortlisted ${tally('shortlisted')}`], ['rejected', `Rejected ${tally('rejected')}`]].map(([v, l]) => (
            <button key={v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>{l}</button>
          ))}
        </div>
      </div>
      <ErrorBox>{apps.error}</ErrorBox>
      {apps.loading ? <Loading /> : list.length === 0 ? <Empty>No applicants here yet.</Empty> : (
        <div className="stack">
          {list.map((a) => <AppCard key={a.id} a={a} showJob={!jobId} say={say} done={apps.reload} />)}
        </div>
      )}
    </>
  )
}

function AppCard({ a, showJob, say, done }) {
  const [remarks, setRemarks] = useState(a.remarks || '')
  const [busy, setBusy] = useState(false)
  useEffect(() => setRemarks(a.remarks || ''), [a.remarks])
  const dirty = remarks !== (a.remarks || '')

  async function set(status) {
    setBusy(true)
    try { await api.put(EP.applications, { id: a.id, status, remarks }); say('ok', `${a.full_name}: ${status}.`); done() }
    catch (e) { say('error', e.message) }
    finally { setBusy(false) }
  }

  return (
    <article className={`card applicant s-${a.status}`}>
      <div className="between">
        <div>
          <h3>{a.full_name}</h3>
          <div className="muted small">{showJob && <>{a.job_title} · </>}applied {fmtDate(a.applied_at)}</div>
        </div>
        <Badge value={a.status} />
      </div>
      <dl className="facts">
        <div><dt>Education</dt><dd>{a.education}</dd></div>
        <div><dt>Contact</dt><dd><a href={`tel:${a.contact_number}`}>{a.contact_number}</a></dd></div>
        <div><dt>Email</dt><dd><a href={`mailto:${a.email}`}>{a.email}</a></dd></div>
        <div><dt>Resume</dt><dd>{a.resume_path ? <a href={resumeUrl(a.resume_path)} target="_blank" rel="noreferrer">View resume ↗</a> : <span className="muted">None uploaded</span>}</dd></div>
      </dl>
      <label className="field">
        <span>Remarks</span>
        <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Strong customer service background, call for interview" />
      </label>
      <div className="wrap-actions">
        <button disabled={busy || a.status === 'shortlisted' && !dirty} onClick={() => set('shortlisted')}>★ {a.status === 'shortlisted' ? 'Update remarks' : 'Shortlist'}</button>
        <button disabled={busy || a.status === 'rejected' && !dirty} className="ghost danger" onClick={() => set('rejected')}>Reject</button>
        {a.status !== 'applied' && <button disabled={busy} className="ghost" onClick={() => set('applied')}>Reset</button>}
      </div>
    </article>
  )
}
