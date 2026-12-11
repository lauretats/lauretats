<?php
// api/auth.php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $user = current_user();
        if (!$user) {
            send_json(401, ['authenticated' => false]);
        }
        send_json(200, ['authenticated' => true, 'user' => $user]);
        break;

    case 'POST':
        $data = get_json_input();
        $action = $data['action'] ?? 'login';

        if ($action === 'logout') {
            $_SESSION = [];
            session_destroy();
            send_json(200, ['message' => 'Logged out successfully.']);
        }

        $email = trim((string)($data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');

        if ($email === '' || $password === '') {
            send_json(400, ['error' => 'Email and password are required.']);
        }

        $stmt = $pdo->prepare("SELECT id, email, password_hash, role, status FROM users WHERE email = ? LIMIT 1");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            send_json(401, ['error' => 'Invalid email or password.']);
        }

        // Rule: An employer account cannot log in until PESO staff approve it.
        if ($user['role'] === 'employer' && $user['status'] !== 'approved') {
            send_json(403, ['error' => 'Your employer account is pending PESO approval.']);
        }

        session_regenerate_id(true);
        $_SESSION['user'] = [
            'id'     => (int)$user['id'],
            'email'  => $user['email'],
            'role'   => $user['role'],
            'status' => $user['status'],
        ];

        send_json(200, [
            'message' => 'Login successful.',
            'user'    => $_SESSION['user'],
        ]);
        break;

    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        send_json(200, ['message' => 'Logged out successfully.']);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}