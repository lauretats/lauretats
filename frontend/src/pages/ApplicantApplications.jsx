import { api, EP } from '../api.js'
import { Badge, Empty, ErrorBox, Flash, Loading, PageHead, fmtDate, useFlash, useLoad } from '../ui.jsx'

export default function ApplicantApplications({ go }) {
  const { data, error, loading, reload } = useLoad(() => api.get(EP.applications))
  const [flash, say] = useFlash()
  const list = data?.applications || []

  async function withdraw(a) {
    if (!confirm(`Withdraw your application to ${a.job_title}?`)) return
    try { await api.del(`${EP.applications}?id=${a.id}`); say('ok', 'Application withdrawn.'); reload() }
    catch (e) { say('error', e.message) }
  }

  return (
    <>
      <PageHead title="My applications" sub="Only you can see these." />
      <Flash flash={flash} />
      <ErrorBox>{error}</ErrorBox>
      {loading ? <Loading /> : list.length === 0 ? (
        <Empty>You haven't applied yet. <button className="link" onClick={() => go('jobs')}>Browse open jobs</button></Empty>
      ) : (
        <div className="stack">
          {list.map((a) => (
            <article key={a.id} className="card row-card">
              <div className="grow">
                <h3>{a.job_title}</h3>
                <div className="muted">{a.company_name} · applied {fmtDate(a.applied_at)}</div>
                {a.remarks && <blockquote className="remark"><b>Employer remarks:</b> {a.remarks}</blockquote>}
              </div>
              <div className="side">
                <Badge value={a.status} />
                <button className="ghost danger" onClick={() => withdraw(a)}>Withdraw</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
