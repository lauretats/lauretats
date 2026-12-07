import { useState } from 'react'
import { api, EP } from '../api.js'
import { Badge, Chips, Empty, ErrorBox, Field, Flash, Loading, Modal, PageHead, SkillPicker, fmtDate, useFlash, useLoad } from '../ui.jsx'

const blank = { title: '', description: '', slots: 1, status: 'open', skill_ids: [] }

export default function EmployerJobs({ go }) {
  const jobs = useLoad(() => api.get(EP.jobs))
  const apps = useLoad(() => api.get(EP.applications))
  const skills = useLoad(() => api.get(EP.skills))
  const [flash, say] = useFlash()
  const [edit, setEdit] = useState(null) // null | job form object
  const [busy, setBusy] = useState(false)

  const list = jobs.data?.job_postings || []
  const counts = {}
  for (const a of apps.data?.applications || []) {
    const c = (counts[a.job_id] ||= { total: 0, short: 0 })
    c.total++; if (a.status === 'shortlisted') c.short++
  }

  async function save(e) {
    e.preventDefault(); setBusy(true)
    try {
      const body = { ...edit, slots: Number(edit.slots) }
      edit.id ? await api.put(EP.jobs, body) : await api.post(EP.jobs, body)
      say('ok', edit.id ? 'Job updated.' : 'Job posted.')
      setEdit(null); jobs.reload()
    } catch (err) { say('error', err.message) }
    finally { setBusy(false) }
  }

  async function toggle(j) {
    try { await api.put(EP.jobs, { id: j.id, status: j.status === 'open' ? 'closed' : 'open' }); jobs.reload() }
    catch (err) { say('error', err.message) }
  }

  async function remove(j) {
    if (!confirm(`Delete "${j.title}"? Its applications will be deleted too.`)) return
    try { await api.del(`${EP.jobs}?id=${j.id}`); say('ok', 'Job deleted.'); jobs.reload(); apps.reload() }
    catch (err) { say('error', err.message) }
  }

  const openEdit = (j) => setEdit({ id: j.id, title: j.title, description: j.description, slots: j.slots, status: j.status, skill_ids: j.skills.map((s) => s.id) })

  return (
    <>
      <PageHead title="My job postings" sub="Only you can edit or delete these.">
        <button onClick={() => setEdit({ ...blank })}>+ New job</button>
      </PageHead>
      <Flash flash={flash} />
      <ErrorBox>{jobs.error}</ErrorBox>
      {jobs.loading ? <Loading /> : list.length === 0 ? <Empty>No postings yet. Create your first job.</Empty> : (
        <div className="grid">
          {list.map((j) => {
            const c = counts[j.id] || { total: 0, short: 0 }
            return (
              <article key={j.id} className="card">
                <header>
                  <div className="between"><h3>{j.title}</h3><Badge value={j.status} /></div>
                  <div className="muted small">{j.slots} slot{j.slots > 1 ? 's' : ''} · posted {fmtDate(j.created_at)}</div>
                </header>
                <p className="clamp">{j.description}</p>
                <Chips items={j.skills} />
                <button className="statline" onClick={() => go('applicants', { job: j.id })}>
                  <b>{c.total}</b> applicant{c.total !== 1 ? 's' : ''} · <b>{c.short}</b> shortlisted <span aria-hidden>→</span>
                </button>
                <footer className="wrap-actions">
                  <button className="ghost" onClick={() => openEdit(j)}>Edit</button>
                  <button className="ghost" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</button>
                  <button className="ghost danger" onClick={() => remove(j)}>Delete</button>
                </footer>
              </article>
            )
          })}
        </div>
      )}

      {edit && (
        <Modal title={edit.id ? 'Edit job' : 'New job'} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="form">
            <Field label="Job title"><input required maxLength={200} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Description"><textarea required rows={5} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="row">
              <Field label="Slots"><input type="number" min={1} required value={edit.slots} onChange={(e) => setEdit({ ...edit, slots: e.target.value })} /></Field>
              <Field label="Status">
                <select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                  <option value="open">Open</option><option value="closed">Closed</option>
                </select>
              </Field>
            </div>
            <div className="field"><span>Required skills</span>
              <SkillPicker all={skills.data?.skills || []} selected={edit.skill_ids} onChange={(ids) => setEdit({ ...edit, skill_ids: ids })} />
            </div>
            <div className="modal-foot">
              <button type="button" className="ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button disabled={busy}>{busy ? 'Saving…' : 'Save job'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
