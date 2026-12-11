// One place for all calls to the PHP API.
// ALWAYS use relative paths that start with /api/ so the same code works locally (Vite proxy),
// on staging and on production. Never hard-code http://localhost/...

// File names of the PHP endpoints (two of them start with an underscore in this repo).
export const EP = {
  auth: 'auth.php',
  users: '_users.php',
  applicants: '_applicants.php',
  employer: 'employer.php',
  jobs: 'job_postings.php',
  applications: 'applications.php',
  skills: 'skills.php',
  reports: 'reports.php',
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }
const BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData
  const res = await fetch(`${BASE}/api/${path}`, {
    credentials: BASE ? 'include' : 'same-origin',
    headers: isForm ? {} : { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith(EP.auth)) onUnauthorized()
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
}
