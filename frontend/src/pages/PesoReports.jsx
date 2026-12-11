import { api, EP } from '../api.js'
import { Badge, ErrorBox, Loading, PageHead, useLoad } from '../ui.jsx'

export default function PesoReports() {
  const { data, error, loading, reload } = useLoad(() => api.get(EP.reports))
  if (loading) return error ? <ErrorBox>{error}</ErrorBox> : <Loading />
  const s = data.summary
  const jobs = data.applicants_per_job
  const skills = data.applicants_per_skill
  const maxJob = Math.max(1, ...jobs.map((j) => +j.total_applicants))
  const maxSkill = Math.max(1, ...skills.map((k) => +k.total_applicants))

  const tiles = [
    ['Registered applicants', s.total_registered_applicants],
    ['Applications', s.total_applications],
    ['Open jobs', s.open_jobs],
    ['Approved employers', s.approved_employers],
    ['Pending employers', s.pending_employers],
  ]

  return (
    <>
      <PageHead title="Reports" sub="Computed on the server from the live database.">
        <button className="ghost" onClick={reload}>↻ Refresh</button>
        <button className="ghost" onClick={() => window.print()}>Print</button>
      </PageHead>
      <div className="tiles">
        {tiles.map(([l, v]) => <div key={l} className={`tile ${l === 'Pending employers' && +v > 0 ? 'alert' : ''}`}><b>{v}</b><span>{l}</span></div>)}
      </div>

      <div className="two">
        <section className="card">
          <h3>Applicants per job</h3>
          {jobs.length === 0 ? <p className="muted">No jobs yet.</p> : (
            <ul className="bars">
              {jobs.map((j) => (
                <li key={j.job_id}>
                  <div className="between">
                    <span><b>{j.job_title}</b> <span className="muted">· {j.company_name}</span> <Badge value={j.job_status} /></span>
                    <b>{j.total_applicants}</b>
                  </div>
                  <div className="bar"><i style={{ width: `${(+j.total_applicants / maxJob) * 100}%` }} /></div>
                  <small className="muted">{j.shortlisted_count} shortlisted · {j.rejected_count} rejected · {j.slots} slot{j.slots > 1 ? 's' : ''}</small>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3>Applicants per skill</h3>
          {skills.length === 0 ? <p className="muted">No skills yet.</p> : (
            <ul className="bars">
              {skills.map((k) => (
                <li key={k.skill_id}>
                  <div className="between"><span>{k.skill_name}</span><b>{k.total_applicants}</b></div>
                  <div className="bar alt"><i style={{ width: `${(+k.total_applicants / maxSkill) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
