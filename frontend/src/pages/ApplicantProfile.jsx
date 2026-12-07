import { useEffect, useRef, useState } from 'react'
import { api, EP } from '../api.js'
import { ErrorBox, Field, Flash, Loading, PageHead, SkillPicker, resumeUrl, useFlash, useLoad } from '../ui.jsx'

export default function ApplicantProfile() {
  const me = useLoad(() => api.get(EP.applicants))
  const skills = useLoad(() => api.get(EP.skills))
  const [f, setF] = useState(null)
  const [ids, setIds] = useState([])
  const [flash, say] = useFlash()
  const [newSkill, setNewSkill] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef()

  useEffect(() => {
    const a = me.data?.applicant
    if (a) { setF({ full_name: a.full_name, contact_number: a.contact_number, address: a.address, education: a.education, resume_path: a.resume_path }); setIds(a.skills.map((s) => s.id)) }
  }, [me.data])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault(); setBusy(true)
    try { await api.put(EP.applicants, { ...f, skill_ids: ids }); say('ok', 'Profile saved.'); me.reload() }
    catch (err) { say('error', err.message) }
    finally { setBusy(false) }
  }

  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    if (!/\.(pdf|docx?)$/i.test(file.name)) { say('error', 'Only PDF, DOC or DOCX files are allowed.'); e.target.value = ''; return }
    const fd = new FormData(); fd.append('resume', file)
    try { await api.upload(EP.applicants, fd); say('ok', 'Resume uploaded.'); me.reload() }
    catch (err) { say('error', err.message) }
    e.target.value = ''
  }

  async function addSkill(e) {
    e.preventDefault()
    if (!newSkill.trim()) return
    try {
      const r = await api.post(EP.skills, { name: newSkill })
      await skills.reload()
      setIds((cur) => cur.includes(r.skill.id) ? cur : [...cur, r.skill.id])
      setNewSkill('')
    } catch (err) { say('error', err.message) }
  }

  if (me.loading || !f) return me.error ? <ErrorBox>{me.error}</ErrorBox> : <Loading />

  return (
    <>
      <PageHead title="My profile" sub="This is what employers see when you apply." />
      <Flash flash={flash} />
      <div className="two">
        <form onSubmit={save} className="card form">
          <h3>Personal details</h3>
          <Field label="Full name"><input required value={f.full_name} onChange={set('full_name')} /></Field>
          <Field label="Contact number"><input required inputMode="tel" value={f.contact_number} onChange={set('contact_number')} /></Field>
          <Field label="Address"><textarea required rows={2} value={f.address} onChange={set('address')} /></Field>
          <Field label="Education"><input required value={f.education} onChange={set('education')} /></Field>

          <h3>Skills</h3>
          <SkillPicker all={skills.data?.skills || []} selected={ids} onChange={setIds} />
          <div className="row">
            <input placeholder="Skill not listed? Add it" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} maxLength={100} />
            <button type="button" className="ghost" onClick={addSkill}>Add</button>
          </div>
          <button disabled={busy} className="block">{busy ? 'Saving…' : 'Save profile'}</button>
        </form>

        <div className="card form">
          <h3>Resume</h3>
          {f.resume_path
            ? <p>Current resume: <a href={resumeUrl(f.resume_path)} target="_blank" rel="noreferrer">{f.resume_path.split('/').pop()}</a></p>
            : <p className="muted">No resume uploaded yet.</p>}
          <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" onChange={upload} hidden />
          <button type="button" onClick={() => fileRef.current.click()}>{f.resume_path ? 'Replace resume' : 'Upload resume'}</button>
          <small className="muted">PDF, DOC or DOCX.</small>
        </div>
      </div>
    </>
  )
}
