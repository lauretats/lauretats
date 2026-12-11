<?php
// api/job_postings.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = require_auth();
        $jobId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

        $baseSql = "
            SELECT jp.*, e.company_name, e.contact_person
            FROM job_postings jp
            JOIN employers e ON jp.employer_id = e.id
            JOIN users u ON e.user_id = u.id
            WHERE u.status = 'approved'
        ";
        $params = [];

        if ($user['role'] === 'applicant') {
            // Applicants browse open postings (or view a specific posting)
            if ($jobId > 0) {
                $baseSql .= " AND jp.id = ?";
                $params[] = $jobId;
            } else {
                $baseSql .= " AND jp.status = 'open'";
            }
        } elseif ($user['role'] === 'employer') {
            // Employers view their own postings
            $employer = get_approved_employer_profile($pdo, (int)$user['id']);
            $baseSql .= " AND jp.employer_id = ?";
            $params[] = (int)$employer['id'];
            if ($jobId > 0) {
                $baseSql .= " AND jp.id = ?";
                $params[] = $jobId;
            }
        } else {
            // PESO staff view all postings
            if ($jobId > 0) {
                $baseSql .= " AND jp.id = ?";
                $params[] = $jobId;
            }
        }

        $baseSql .= " ORDER BY jp.created_at DESC";
        $stmt = $pdo->prepare($baseSql);
        $stmt->execute($params);
        $jobs = $stmt->fetchAll();

        // Attach required skills to each posting
        $skillStmt = $pdo->prepare("
            SELECT s.id, s.name
            FROM job_skills js
            JOIN skills s ON js.skill_id = s.id
            WHERE js.job_id = ?
        ");
        foreach ($jobs as &$job) {
            $skillStmt->execute([(int)$job['id']]);
            $job['skills'] = $skillStmt->fetchAll();
        }
        unset($job);

        if ($jobId > 0) {
            if (empty($jobs)) {
                send_json(404, ['error' => 'Job posting not found.']);
            }
            send_json(200, ['job_posting' => $jobs[0]]);
        }

        send_json(200, ['job_postings' => $jobs]);
        break;

    case 'POST':
        // Rule: Only approved employers can post jobs
        $user = require_role(['employer']);
        $employer = get_approved_employer_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $slots = (int)($data['slots'] ?? 1);
        $status = trim((string)($data['status'] ?? 'open'));

        if ($title === '' || $description === '' || $slots <= 0) {
            send_json(400, ['error' => 'title, description, and positive slots are required.']);
        }
        if (!in_array($status, ['open', 'closed'], true)) {
            send_json(400, ['error' => 'status must be open or closed.']);
        }

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare("
                INSERT INTO job_postings (employer_id, title, description, slots, status)
                VALUES (?, ?, ?, ?, ?)
            ");
            $ins->execute([(int)$employer['id'], $title, $description, $slots, $status]);
            $jobId = (int)$pdo->lastInsertId();

            if (isset($data['skill_ids']) && is_array($data['skill_ids'])) {
                $insSkill = $pdo->prepare("INSERT IGNORE INTO job_skills (job_id, skill_id) VALUES (?, ?)");
                foreach ($data['skill_ids'] as $sid) {
                    $sidInt = (int)$sid;
                    if ($sidInt > 0) {
                        $insSkill->execute([$jobId, $sidInt]);
                    }
                }
            }

            $pdo->commit();
            send_json(201, [
                'message' => 'Job posting created.',
                'job_id'  => $jobId,
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            send_json(400, ['error' => 'Failed to create job posting. Verify skill IDs exist.']);
        }
        break;

    case 'PUT':
        // Rule: An employer can only edit their own job postings
        $user = require_role(['employer']);
        $employer = get_approved_employer_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $jobId = (int)($data['id'] ?? 0);
        if ($jobId <= 0) {
            send_json(400, ['error' => 'Job posting id is required.']);
        }

        $job = assert_job_ownership($pdo, $jobId, (int)$employer['id']);

        $title = trim((string)($data['title'] ?? $job['title']));
        $description = trim((string)($data['description'] ?? $job['description']));
        $slots = isset($data['slots']) ? (int)$data['slots'] : (int)$job['slots'];
        $status = trim((string)($data['status'] ?? $job['status']));

        if ($title === '' || $description === '' || $slots <= 0 || !in_array($status, ['open', 'closed'], true)) {
            send_json(400, ['error' => 'Invalid title, description, slots, or status.']);
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare("
                UPDATE job_postings
                SET title = ?, description = ?, slots = ?, status = ?
                WHERE id = ?
            ");
            $upd->execute([$title, $description, $slots, $status, $jobId]);

            if (isset($data['skill_ids']) && is_array($data['skill_ids'])) {
                $delSkills = $pdo->prepare("DELETE FROM job_skills WHERE job_id = ?");
                $delSkills->execute([$jobId]);

                $insSkill = $pdo->prepare("INSERT IGNORE INTO job_skills (job_id, skill_id) VALUES (?, ?)");
                foreach ($data['skill_ids'] as $sid) {
                    $sidInt = (int)$sid;
                    if ($sidInt > 0) {
                        $insSkill->execute([$jobId, $sidInt]);
                    }
                }
            }

            $pdo->commit();
            send_json(200, ['message' => 'Job posting updated.']);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            send_json(400, ['error' => 'Failed to update job posting.']);
        }
        break;

    case 'DELETE':
        // Rule: An employer can only delete their own job postings
        $user = require_role(['employer']);
        $employer = get_approved_employer_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $jobId = isset($_GET['id']) ? (int)$_GET['id'] : (int)($data['id'] ?? 0);
        if ($jobId <= 0) {
            send_json(400, ['error' => 'Job posting id is required.']);
        }

        assert_job_ownership($pdo, $jobId, (int)$employer['id']);

        $del = $pdo->prepare("DELETE FROM job_postings WHERE id = ?");
        $del->execute([$jobId]);
        send_json(200, ['message' => 'Job posting deleted.']);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}