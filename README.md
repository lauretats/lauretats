## My system: TrabahoLumina: Job Fair Applicant Registry

**Developer:** Arturo Laure Jr. (BSIT-3D)

### The problem in my own words
Twice a year, the Sta. Lumina employment office holds a job fair, and around 500 applicants show up. The trouble is that every applicant has to write the same details again on a new form for each employer they visit, which wastes time for everyone in line. Employers then go home with piles of paper resumes that they can't search or sort, so good applicants get lost in the stack. My system, TrabahoLumina, will let each applicant make one profile with their skills and resume, and let employers shortlist the people they want online.

### Roles
| Role | What they can do |
| --- | --- |
| Applicant | Create and edit their own profile (skills, resume upload), browse job postings, apply to jobs, and view or withdraw only their own applications |
| Employer | Register an account (needs PESO approval), create, edit and delete their own job postings, view applicants to their own jobs, and shortlist them with remarks |
| PESO staff | Approve or reject employer accounts, view all postings and applications, and view every report (applicants per job and per skill) |

### Demo Accounts

Use the following account to sign in to the system:

| Account | Email | Password | Role / Status |
| --- | --- | --- | --- |
| PESO Admin | `peso.admin@stalumina.gov.ph` | `password` | `peso` / Approved |

**Applicant and Employer accounts:** There are no pre-seeded demo accounts for these roles. Create them through the registration page. Employer accounts start as **Pending** and must be approved by PESO staff before the employer can log in.


### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, email, password_hash, role (applicant / employer / peso), status (pending / approved), created_at |
| applicants | id, user_id, full_name, contact_number, address, education, resume_path, created_at |
| skills | id, name |
| applicant_skills | id, applicant_id, skill_id |
| employers | id, user_id, company_name, contact_person, contact_number |
| job_postings | id, employer_id, title, description, slots, status (open / closed), created_at |
| job_skills | id, job_id, skill_id |
| applications | id, applicant_id, job_id, status (applied / shortlisted / rejected), remarks, applied_at |

### Key feature
Employers shortlist applicants per job (with remarks), and the system reports the number of applicants per job and per skill. PHP checks that an employer can only shortlist applicants of their own jobs and that an applicant cannot apply twice to the same job, because anyone could bypass React by calling the API directly. The report counts are computed in PHP/SQL so they cannot be faked from the browser.

### Rules (who can do what)
- Every PHP endpoint checks the logged-in user's role on the server; React hiding a button is never the only protection.
- An applicant can only view, edit and withdraw their own profile and applications.
- An applicant can apply to a job only once, and only if the job is open.
- An employer can only edit, delete and shortlist for their own job postings and the applications to them.
- An employer account cannot log in or post jobs until PESO staff approve it.
- Only PESO staff can approve employer accounts and view the full reports across all jobs and skills.
- Passwords are stored hashed, all queries use prepared statements, and no passwords appear in the code.
## My system: TrabahoLumina: Job Fair Applicant Registry

**Developer:** Arturo Laure Jr. (BSIT-3D)

### The problem in my own words
Twice a year, the Sta. Lumina employment office holds a job fair, and around 500 applicants show up. The trouble is that every applicant has to write the same details again on a new form for each employer they visit, which wastes time for everyone in line. Employers then go home with piles of paper resumes that they can't search or sort, so good applicants get lost in the stack. My system, TrabahoLumina, will let each applicant make one profile with their skills and resume, and let employers shortlist the people they want online.

### Roles
| Role | What they can do |
| --- | --- |
| Applicant | Create and edit their own profile (skills, resume upload), browse job postings, apply to jobs, and view or withdraw only their own applications |
| Employer | Register an account (needs PESO approval), create, edit and delete their own job postings, view applicants to their own jobs, and shortlist them with remarks |
| PESO staff | Approve or reject employer accounts, view all postings and applications, and view every report (applicants per job and per skill) |

### Demo Accounts

Use the following account to sign in to the system:

| Account | Email | Password | Role / Status |
| --- | --- | --- | --- |
| PESO Admin | `peso.admin@stalumina.gov.ph` | `password` | `peso` / Approved |

**Applicant and Employer accounts:** There are no pre-seeded demo accounts for these roles. Create them through the registration page. Employer accounts start as **Pending** and must be approved by PESO staff before the employer can log in.


### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, email, password_hash, role (applicant / employer / peso), status (pending / approved), created_at |
| applicants | id, user_id, full_name, contact_number, address, education, resume_path, created_at |
| skills | id, name |
| applicant_skills | id, applicant_id, skill_id |
| employers | id, user_id, company_name, contact_person, contact_number |
| job_postings | id, employer_id, title, description, slots, status (open / closed), created_at |
| job_skills | id, job_id, skill_id |
| applications | id, applicant_id, job_id, status (applied / shortlisted / rejected), remarks, applied_at |

### Key feature
Employers shortlist applicants per job (with remarks), and the system reports the number of applicants per job and per skill. PHP checks that an employer can only shortlist applicants of their own jobs and that an applicant cannot apply twice to the same job, because anyone could bypass React by calling the API directly. The report counts are computed in PHP/SQL so they cannot be faked from the browser.

### Rules (who can do what)
- Every PHP endpoint checks the logged-in user's role on the server; React hiding a button is never the only protection.
- An applicant can only view, edit and withdraw their own profile and applications.
- An applicant can apply to a job only once, and only if the job is open.
- An employer can only edit, delete and shortlist for their own job postings and the applications to them.
- An employer account cannot log in or post jobs until PESO staff approve it.
- Only PESO staff can approve employer accounts and view the full reports across all jobs and skills.
- Passwords are stored hashed, all queries use prepared statements, and no passwords appear in the code.