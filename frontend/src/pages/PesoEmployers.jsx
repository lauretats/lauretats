import { api, EP } from '../api.js'
import { Badge, Empty, ErrorBox, Flash, Loading, PageHead, fmtDate, useFlash, useLoad } from '../ui.jsx'

export default function PesoEmployers() {
  const { data, error, loading, reload } = useLoad(() => api.get(EP.employer))
  const [flash, say] = useFlash()
  const list = data?.employers || []
  const pending = list.filter((e) => e.account_status === 'pending')
  const approved = list.filter((e) => e.account_status === 'approved')

  async function decide(e, status) {
    if (status === 'rejected' && !confirm(`Reject and remove ${e.company_name}? This deletes the registration.`)) return
    try { const r = await api.put(EP.users, { user_id: e.user_id, status }); say('ok', r.message); reload() }
    catch (err) { say('error', err.message) }
  }

  return (
    <>
      <PageHead title="Employer accounts" sub="Employers cannot log in or post jobs until you approve them." />
      <Flash flash={flash} />
      <ErrorBox>{error}</ErrorBox>
      {loading ? <Loading /> : (
        <>
          <h3 className="section">Waiting for approval ({pending.length})</h3>
          {pending.length === 0 ? <Empty>Nothing waiting. All caught up.</Empty> : (
            <div className="stack">
              {pending.map((e) => (
                <article key={e.id} className="card row-card">
                  <div className="grow">
                    <h3>{e.company_name}</h3>
                    <div className="muted">{e.contact_person} · {e.contact_number} · {e.email}</div>
                    <div className="muted small">Registered {fmtDate(e.created_at)}</div>
                  </div>
                  <div className="side">
                    <button onClick={() => decide(e, 'approved')}>Approve</button>
                    <button className="ghost danger" onClick={() => decide(e, 'rejected')}>Reject</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <h3 className="section">Approved ({approved.length})</h3>
          <div className="stack">
            {approved.map((e) => (
              <article key={e.id} className="card row-card">
                <div className="grow"><h3>{e.company_name}</h3><div className="muted">{e.contact_person} · {e.contact_number} · {e.email}</div></div>
                <Badge value="approved" />
              </article>
            ))}
            {approved.length === 0 && <Empty>No approved employers yet.</Empty>}
          </div>
        </>
      )}
    </>
  )
}
