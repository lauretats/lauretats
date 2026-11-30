<?php
// api/users.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Rule: Only PESO staff can view all user accounts / pending employers
        require_role(['peso']);
        $role = $_GET['role'] ?? null;
        $status = $_GET['status'] ?? null;

        $sql = "SELECT id, email, role, status, created_at FROM users WHERE 1=1";
        $params = [];

        if ($role !== null && in_array($role, ['applicant', 'employer', 'peso'], true)) {
            $sql .= " AND role = ?";
            $params[] = $role;
        }
        if ($status !== null && in_array($status, ['pending', 'approved'], true)) {
            $sql .= " AND status = ?";
            $params[] = $status;
        }
        $sql .= " ORDER BY created_at DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        send_json(200, ['users' => $stmt->fetchAll()]);
        break;

    case 'POST':
        // Public registration for applicant or employer
        $data = get_json_input();
        $email = trim((string)($data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');
        $role = trim((string)($data['role'] ?? ''));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            send_json(400, ['error' => 'Valid email is required.']);
        }
        if (strlen($password) < 6) {
            send_json(400, ['error' => 'Password must be at least 6 characters.']);
        }
        if (!in_array($role, ['applicant', 'employer'], true)) {
            send_json(400, ['error' => 'Role must be applicant or employer.']);
        }

        // Check duplicate email
        $check = $pdo->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");
        $check->execute([$email]);
        if ($check->fetch()) {
            send_json(409, ['error' => 'Email is already registered.']);
        }

        // Employers start as pending; applicants are approved immediately
        $status = ($role === 'employer') ? 'pending' : 'approved';
        $hash = password_hash($password, PASSWORD_DEFAULT);

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)");
            $stmt->execute([$email, $hash, $role, $status]);
            $userId = (int)$pdo->lastInsertId();

            if ($role === 'applicant') {
                $fullName = trim((string)($data['full_name'] ?? ''));
                $contact = trim((string)($data['contact_number'] ?? ''));
                $address = trim((string)($data['address'] ?? ''));
                $education = trim((string)($data['education'] ?? ''));

                if ($fullName === '' || $contact === '' || $address === '' || $education === '') {
                    $pdo->rollBack();
                    send_json(400, ['error' => 'full_name, contact_number, address, and education are required for applicants.']);
                }

                $appStmt = $pdo->prepare("
                    INSERT INTO applicants (user_id, full_name, contact_number, address, education)
                    VALUES (?, ?, ?, ?, ?)
                ");
                $appStmt->execute([$userId, $fullName, $contact, $address, $education]);
            } else {
                $companyName = trim((string)($data['company_name'] ?? ''));
                $contactPerson = trim((string)($data['contact_person'] ?? ''));
                $contactNumber = trim((string)($data['contact_number'] ?? ''));

                if ($companyName === '' || $contactPerson === '' || $contactNumber === '') {
                    $pdo->rollBack();
                    send_json(400, ['error' => 'company_name, contact_person, and contact_number are required for employers.']);
                }

                $empStmt = $pdo->prepare("
                    INSERT INTO employers (user_id, company_name, contact_person, contact_number)
                    VALUES (?, ?, ?, ?)
                ");
                $empStmt->execute([$userId, $companyName, $contactPerson, $contactNumber]);
            }

            $pdo->commit();
            send_json(201, [
                'message' => $role === 'employer'
                    ? 'Employer registered. Awaiting PESO staff approval before login.'
                    : 'Applicant registered successfully.',
                'user_id' => $userId,
                'status'  => $status,
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            send_json(500, ['error' => 'Registration failed.']);
        }
        break;

    case 'PUT':
        // Rule: Only PESO staff can approve or reject employer accounts
        require_role(['peso']);
        $data = get_json_input();
        $targetUserId = (int)($data['user_id'] ?? 0);
        $decision = trim((string)($data['status'] ?? '')); // 'approved' or 'rejected'

        if ($targetUserId <= 0 || !in_array($decision, ['approved', 'rejected'], true)) {
            send_json(400, ['error' => 'Valid user_id and status (approved or rejected) are required.']);
        }

        $stmt = $pdo->prepare("SELECT id, role FROM users WHERE id = ? LIMIT 1");
        $stmt->execute([$targetUserId]);
        $targetUser = $stmt->fetch();

        if (!$targetUser || $targetUser['role'] !== 'employer') {
            send_json(404, ['error' => 'Employer account not found.']);
        }

        if ($decision === 'rejected') {
            $del = $pdo->prepare("DELETE FROM users WHERE id = ?");
            $del->execute([$targetUserId]);
            send_json(200, ['message' => 'Employer registration rejected and removed.']);
        }

        $upd = $pdo->prepare("UPDATE users SET status = 'approved' WHERE id = ?");
        $upd->execute([$targetUserId]);
        send_json(200, ['message' => 'Employer account approved.']);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}