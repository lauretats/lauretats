<?php
// api/employers.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = require_role(['employer', 'peso']);

        if ($user['role'] === 'employer') {
            $employer = get_approved_employer_profile($pdo, (int)$user['id']);
            send_json(200, ['employer' => $employer]);
        }

        // PESO staff can view all employers with their user approval status
        $stmt = $pdo->query("
            SELECT e.*, u.email, u.status AS account_status, u.created_at
            FROM employers e
            JOIN users u ON e.user_id = u.id
            ORDER BY u.created_at DESC
        ");
        send_json(200, ['employers' => $stmt->fetchAll()]);
        break;

    case 'PUT':
        $user = require_role(['employer']);
        $employer = get_approved_employer_profile($pdo, (int)$user['id']);
        $data = get_json_input();

        $companyName = trim((string)($data['company_name'] ?? $employer['company_name']));
        $contactPerson = trim((string)($data['contact_person'] ?? $employer['contact_person']));
        $contactNumber = trim((string)($data['contact_number'] ?? $employer['contact_number']));

        if ($companyName === '' || $contactPerson === '' || $contactNumber === '') {
            send_json(400, ['error' => 'company_name, contact_person, and contact_number are required.']);
        }

        $upd = $pdo->prepare("
            UPDATE employers
            SET company_name = ?, contact_person = ?, contact_number = ?
            WHERE id = ?
        ");
        $upd->execute([$companyName, $contactPerson, $contactNumber, (int)$employer['id']]);
        send_json(200, ['message' => 'Employer profile updated.']);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}