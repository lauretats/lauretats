<?php
// api/applications.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = require_role(['applicant', 'employer', 'peso']);

        if ($user['role'] === 'applicant') {
            // Rule: An applicant can only view their own applications
            $profile = get_applicant_profile($pdo, (int)$user['id']);
            $stmt = $pdo->prepare("
                SELECT app.*, jp.title AS job_title, jp.status AS job_status, e.company_name
                FROM applications app
                JOIN job_postings jp ON app.job_id = jp.id
                JOIN employers e ON jp.employer_id = e.id
                WHERE app.applicant_id = ?
                ORDER BY app.applied_at DESC
            ");
            $stmt->execute([(int)$profile['id']]);
            send_json(200, ['applications' => $stmt->fetchAll()]);
        }

        if ($user['role'] === 'employer') {
            // Rule: An employer can only view applications to their own job postings
            $employer = get_approved_employer_profile($pdo, (int)$user['id']);
            $jobId = isset($_GET['job_id']) ? (int)$_GET['job_id'] : 0;

            $sql = "
                SELECT app.*, jp.title AS job_title, a.full_name, a.contact_number, a.education, a.resume_path, u.email
                FROM applications app
                JOIN job_postings jp ON app.job_id = jp.id
                JOIN applicants a ON app.applicant_id = a.id
                JOIN users u ON a.user_id = u.id
                WHERE jp.employer_id = ?
            ";
            $params = [(int)$employer['id']];

            if ($jobId > 0) {
                assert_job_ownership($pdo, $jobId, (int)$employer['id']);
                $sql .= " AND app.job_id = ?";
                $params[] = $jobId;
            }

            $sql .= " ORDER BY app.applied_at DESC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            send_json(200, ['applications' => $stmt->fetchAll()]);
        }

        // PESO staff view all applications across all postings
        $stmt = $pdo->query("
            SELECT app.*, jp.title AS job_title, e.company_name, a.full_name, u.email
            FROM applications app
            JOIN job_postings jp ON app.job_id = jp.id
            JOIN employers e ON jp.employer_id = e.id
            JOIN applicants a ON app.applicant_id = a.id
            JOIN users u ON a.user_id = u.id
            ORDER BY app.applied_at DESC
        ");
        send_json(200, ['applications' => $stmt->fetchAll()]);
        break;

    case 'POST':
        // Rule: Only applicants can apply; only once per job; only if job is open
        $user = require_role(['applicant']);
        $profile = get_applicant_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $jobId = (int)($data['job_id'] ?? 0);
        if ($jobId <= 0) {
            send_json(400, ['error' => 'Valid job_id is required.']);
        }

        assert_can_apply($pdo, (int)$profile['id'], $jobId);

        $ins = $pdo->prepare("
            INSERT INTO applications (applicant_id, job_id, status)
            VALUES (?, ?, 'applied')
        ");
        $ins->execute([(int)$profile['id'], $jobId]);

        send_json(201, [
            'message'        => 'Application submitted successfully.',
            'application_id' => (int)$pdo->lastInsertId(),
        ]);
        break;

    case 'PUT':
        // Rule: An employer can only shortlist/reject applications to their own job postings
        $user = require_role(['employer']);
        $employer = get_approved_employer_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $applicationId = (int)($data['id'] ?? 0);
        $status = trim((string)($data['status'] ?? ''));
        $remarks = isset($data['remarks']) ? trim((string)$data['remarks']) : null;

        if ($applicationId <= 0 || !in_array($status, ['applied', 'shortlisted', 'rejected'], true)) {
            send_json(400, ['error' => 'Valid application id and status (applied, shortlisted, rejected) are required.']);
        }

        $stmt = $pdo->prepare("
            SELECT app.*, jp.employer_id
            FROM applications app
            JOIN job_postings jp ON app.job_id = jp.id
            WHERE app.id = ?
            LIMIT 1
        ");
        $stmt->execute([$applicationId]);
        $application = $stmt->fetch();

        if (!$application) {
            send_json(404, ['error' => 'Application not found.']);
        }
        if ((int)$application['employer_id'] !== (int)$employer['id']) {
            send_json(403, ['error' => 'Forbidden. You cannot update applications for another employer\'s job.']);
        }

        $upd = $pdo->prepare("UPDATE applications SET status = ?, remarks = ? WHERE id = ?");
        $upd->execute([$status, $remarks, $applicationId]);

        send_json(200, ['message' => 'Application status and remarks updated.']);
        break;

    case 'DELETE':
        // Rule: An applicant can withdraw only their own applications
        $user = require_role(['applicant']);
        $profile = get_applicant_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $applicationId = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($applicationId <= 0) {
            send_json(400, ['error' => 'Application id is required.']);
        }

        $stmt = $pdo->prepare("SELECT id, applicant_id FROM applications WHERE id = ? LIMIT 1");
        $stmt->execute([$applicationId]);
        $application = $stmt->fetch();

        if (!$application) {
            send_json(404, ['error' => 'Application not found.']);
        }
        if ((int)$application['applicant_id'] !== (int)$profile['id']) {
            send_json(403, ['error' => 'Forbidden. You can only withdraw your own applications.']);
        }

        $del = $pdo->prepare("DELETE FROM applications WHERE id = ?");
        $del->execute([$applicationId]);

        send_json(200, ['message' => 'Application withdrawn.']);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}