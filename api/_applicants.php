<?php
// api/applicants.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = require_role(['applicant', 'employer', 'peso']);

        // Rule: An applicant can only view their own profile
        if ($user['role'] === 'applicant') {
            $profile = get_applicant_profile($pdo, (int)$user['id']);
            $skillStmt = $pdo->prepare("
                SELECT s.id, s.name
                FROM applicant_skills aps
                JOIN skills s ON aps.skill_id = s.id
                WHERE aps.applicant_id = ?
                ORDER BY s.name ASC
            ");
            $skillStmt->execute([(int)$profile['id']]);
            $profile['skills'] = $skillStmt->fetchAll();
            send_json(200, ['applicant' => $profile]);
        }

        // Employers (approved) and PESO can inspect a specific applicant or list applicants
        if ($user['role'] === 'employer') {
            get_approved_employer_profile($pdo, (int)$user['id']);
        }

        $applicantId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
        if ($applicantId > 0) {
            $stmt = $pdo->prepare("
                SELECT a.*, u.email
                FROM applicants a
                JOIN users u ON a.user_id = u.id
                WHERE a.id = ?
                LIMIT 1
            ");
            $stmt->execute([$applicantId]);
            $applicant = $stmt->fetch();
            if (!$applicant) {
                send_json(404, ['error' => 'Applicant not found.']);
            }
            $skillStmt = $pdo->prepare("
                SELECT s.id, s.name
                FROM applicant_skills aps
                JOIN skills s ON aps.skill_id = s.id
                WHERE aps.applicant_id = ?
            ");
            $skillStmt->execute([$applicantId]);
            $applicant['skills'] = $skillStmt->fetchAll();
            send_json(200, ['applicant' => $applicant]);
        }

        $stmt = $pdo->query("
            SELECT a.id, a.full_name, a.contact_number, a.address, a.education, a.resume_path, u.email
            FROM applicants a
            JOIN users u ON a.user_id = u.id
            ORDER BY a.created_at DESC
        ");
        send_json(200, ['applicants' => $stmt->fetchAll()]);
        break;

    case 'POST':
        // Handle resume file upload (multipart/form-data) for logged-in applicant
        $user = require_role(['applicant']);
        $profile = get_applicant_profile($pdo, (int)$user['id']);

        if (!isset($_FILES['resume']) || $_FILES['resume']['error'] !== UPLOAD_ERR_OK) {
            send_json(400, ['error' => 'Valid PDF or DOCX resume file is required under field "resume".']);
        }

        $allowedExt = ['pdf', 'doc', 'docx'];
        $origName = $_FILES['resume']['name'];
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowedExt, true)) {
            send_json(400, ['error' => 'Invalid file format. Only PDF, DOC, and DOCX are allowed.']);
        }

        $uploadDir = dirname(__DIR__) . '/uploads/resumes';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $newFilename = 'resume_' . $profile['id'] . '_' . time() . '.' . $ext;
        $destPath = $uploadDir . '/' . $newFilename;
        if (!move_uploaded_file($_FILES['resume']['tmp_name'], $destPath)) {
            send_json(500, ['error' => 'Failed to save uploaded resume.']);
        }

        $relativePath = 'uploads/resumes/' . $newFilename;
        $upd = $pdo->prepare("UPDATE applicants SET resume_path = ? WHERE id = ?");
        $upd->execute([$relativePath, (int)$profile['id']]);

        send_json(200, [
            'message'     => 'Resume uploaded successfully.',
            'resume_path' => $relativePath,
        ]);
        break;

    case 'PUT':
        // Rule: An applicant can only edit their own profile and skills
        $user = require_role(['applicant']);
        $profile = get_applicant_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $fullName = trim((string)($data['full_name'] ?? $profile['full_name']));
        $contact = trim((string)($data['contact_number'] ?? $profile['contact_number']));
        $address = trim((string)($data['address'] ?? $profile['address']));
        $education = trim((string)($data['education'] ?? $profile['education']));
        $resumePath = array_key_exists('resume_path', $data) ? trim((string)$data['resume_path']) : $profile['resume_path'];

        if ($fullName === '' || $contact === '' || $address === '' || $education === '') {
            send_json(400, ['error' => 'full_name, contact_number, address, and education cannot be empty.']);
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare("
                UPDATE applicants
                SET full_name = ?, contact_number = ?, address = ?, education = ?, resume_path = ?
                WHERE id = ?
            ");
            $upd->execute([$fullName, $contact, $address, $education, $resumePath, (int)$profile['id']]);

            // Sync applicant_skills if skill_ids array is provided
            if (isset($data['skill_ids']) && is_array($data['skill_ids'])) {
                $delSkills = $pdo->prepare("DELETE FROM applicant_skills WHERE applicant_id = ?");
                $delSkills->execute([(int)$profile['id']]);

                $insSkill = $pdo->prepare("INSERT IGNORE INTO applicant_skills (applicant_id, skill_id) VALUES (?, ?)");
                foreach ($data['skill_ids'] as $sid) {
                    $sidInt = (int)$sid;
                    if ($sidInt > 0) {
                        $insSkill->execute([(int)$profile['id'], $sidInt]);
                    }
                }
            }

            $pdo->commit();
            send_json(200, ['message' => 'Applicant profile updated successfully.']);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            send_json(400, ['error' => 'Failed to update profile. Verify skill IDs exist.']);
        }
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}