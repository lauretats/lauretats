<?php
// api/_rules.php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

/**
 * Fetches the applicant profile ID for the logged-in applicant user.
 */
function get_applicant_profile(PDO $pdo, int $user_id): array {
    $stmt = $pdo->prepare("SELECT * FROM applicants WHERE user_id = ? LIMIT 1");
    $stmt->execute([$user_id]);
    $profile = $stmt->fetch();
    if (!$profile) {
        send_json(404, ['error' => 'Applicant profile not found. Complete your profile first.']);
    }
    return $profile;
}

/**
 * Fetches the employer profile for the logged-in employer user and enforces PESO approval.
 */
function get_approved_employer_profile(PDO $pdo, int $user_id): array {
    $stmt = $pdo->prepare("
        SELECT e.*, u.status AS account_status
        FROM employers e
        JOIN users u ON e.user_id = u.id
        WHERE e.user_id = ?
        LIMIT 1
    ");
    $stmt->execute([$user_id]);
    $employer = $stmt->fetch();
    if (!$employer) {
        send_json(404, ['error' => 'Employer profile not found.']);
    }
    if ($employer['account_status'] !== 'approved') {
        send_json(403, ['error' => 'Employer account is pending PESO approval.']);
    }
    return $employer;
}

/**
 * Rule: An employer can only edit, delete, and shortlist for their own job postings.
 */
function assert_job_ownership(PDO $pdo, int $job_id, int $employer_id): array {
    $stmt = $pdo->prepare("SELECT * FROM job_postings WHERE id = ? LIMIT 1");
    $stmt->execute([$job_id]);
    $job = $stmt->fetch();
    if (!$job) {
        send_json(404, ['error' => 'Job posting not found.']);
    }
    if ((int)$job['employer_id'] !== $employer_id) {
        send_json(403, ['error' => 'Forbidden. You do not own this job posting.']);
    }
    return $job;
}

/**
 * Rule: An applicant can apply to a job only once, and only if the job is open.
 */
function assert_can_apply(PDO $pdo, int $applicant_id, int $job_id): array {
    $stmt = $pdo->prepare("SELECT * FROM job_postings WHERE id = ? LIMIT 1");
    $stmt->execute([$job_id]);
    $job = $stmt->fetch();
    if (!$job) {
        send_json(404, ['error' => 'Job posting not found.']);
    }
    if ($job['status'] !== 'open') {
        send_json(409, ['error' => 'Cannot apply. This job posting is already closed.']);
    }

    $dupStmt = $pdo->prepare("SELECT id FROM applications WHERE applicant_id = ? AND job_id = ? LIMIT 1");
    $dupStmt->execute([$applicant_id, $job_id]);
    if ($dupStmt->fetch()) {
        send_json(409, ['error' => 'Conflict. You have already applied to this job posting.']);
    }
    return $job;
}