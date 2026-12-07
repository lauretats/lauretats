import { useEffect, useState } from 'react'
import { api, EP } from '../api.js'
import { ErrorBox, Field, Flash, Loading, PageHead, useFlash, useLoad } from '../ui.jsx'

export default function EmployerCompany() {
  const { data, error, loading, reload } = useLoad(() => api.get(EP.employer))
  const [f, setF] = useState(null)
  const [flash, say] = useFlash()
  useEffect(() => { const e = data?.employer; if (e) setF({ company_name: e.company_name, contact_person: e.contact_person, contact_number: e.contact_number }) }, [data])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    try { await api.put(EP.employer, f); say('ok', 'Company profile saved.'); reload() }
    catch (err) { say('error', err.message) }
  }

  if (loading || !f) return error ? <ErrorBox>{error}</ErrorBox> : <Loading />
  return (
    <>
      <PageHead title="Company profile" />
      <Flash flash={flash} />
      <form onSubmit={save} className="card form narrow">
        <Field label="Company name"><input required value={f.company_name} onChange={set('company_name')} /></Field>
        <Field label="Contact person"><input required value={f.contact_person} onChange={set('contact_person')} /></Field>
        <Field label="Contact number"><input required inputMode="tel" value={f.contact_number} onChange={set('contact_number')} /></Field>
        <button className="block">Save</button>
      </form>
    </>
  )
}
