<?php
// api/reports.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Rule: Only PESO staff can view the full reports across all jobs and skills
        require_role(['peso']);

        // Report 1: Applicants per Job
        $jobStmt = $pdo->query("
            SELECT
                jp.id AS job_id,
                jp.title AS job_title,
                jp.status AS job_status,
                jp.slots,
                e.company_name,
                COUNT(a.id) AS total_applicants,
                SUM(CASE WHEN a.status = 'shortlisted' THEN 1 ELSE 0 END) AS shortlisted_count,
                SUM(CASE WHEN a.status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
            FROM job_postings jp
            JOIN employers e ON jp.employer_id = e.id
            LEFT JOIN applications a ON jp.id = a.job_id
            GROUP BY jp.id, jp.title, jp.status, jp.slots, e.company_name
            ORDER BY total_applicants DESC, jp.title ASC
        ");
        $applicantsPerJob = $jobStmt->fetchAll();

        // Report 2: Applicants per Skill
        $skillStmt = $pdo->query("
            SELECT
                s.id AS skill_id,
                s.name AS skill_name,
                COUNT(DISTINCT aps.applicant_id) AS total_applicants
            FROM skills s
            LEFT JOIN applicant_skills aps ON s.id = aps.skill_id
            GROUP BY s.id, s.name
            ORDER BY total_applicants DESC, s.name ASC
        ");
        $applicantsPerSkill = $skillStmt->fetchAll();

        // Summary Totals
        $summaryStmt = $pdo->query("
            SELECT
                (SELECT COUNT(*) FROM applicants) AS total_registered_applicants,
                (SELECT COUNT(*) FROM employers e JOIN users u ON e.user_id = u.id WHERE u.status = 'approved') AS approved_employers,
                (SELECT COUNT(*) FROM employers e JOIN users u ON e.user_id = u.id WHERE u.status = 'pending') AS pending_employers,
                (SELECT COUNT(*) FROM job_postings WHERE status = 'open') AS open_jobs,
                (SELECT COUNT(*) FROM applications) AS total_applications
        ");
        $summary = $summaryStmt->fetch();

        send_json(200, [
            'summary'              => $summary,
            'applicants_per_job'   => $applicantsPerJob,
            'applicants_per_skill' => $applicantsPerSkill,
        ]);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}