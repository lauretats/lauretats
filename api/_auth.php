<?php
// api/_auth.php
declare(strict_types=1);

require_once __DIR__ . '/_db.php';

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function current_user(): ?array {
    return $_SESSION['user'] ?? null;
}

function require_auth(): array {
    $user = current_user();
    if (!$user) {
        send_json(401, ['error' => 'Unauthorized. Please log in.']);
    }
    return $user;
}

function require_role(array $allowed_roles): array {
    $user = require_auth();
    if (!in_array($user['role'], $allowed_roles, true)) {
        send_json(403, ['error' => 'Forbidden. Insufficient permissions for role: ' . $user['role']]);
    }
    return $user;
}