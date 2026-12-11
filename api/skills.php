<?php
// api/skills.php
declare(strict_types=1);

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("SELECT id, name FROM skills ORDER BY name ASC");
        send_json(200, ['skills' => $stmt->fetchAll()]);
        break;

    case 'POST':
        // Allow authenticated users (applicants, approved employers, peso) to add a missing skill tag
        $user = require_auth();
        if ($user['role'] === 'employer') {
            get_approved_employer_profile($pdo, (int)$user['id']);
        }

        $data = get_json_input();
        $name = trim((string)($data['name'] ?? ''));
        if ($name === '') {
            send_json(400, ['error' => 'Skill name is required.']);
        }

        $check = $pdo->prepare("SELECT id, name FROM skills WHERE LOWER(name) = LOWER(?) LIMIT 1");
        $check->execute([$name]);
        $existing = $check->fetch();
        if ($existing) {
            send_json(200, ['message' => 'Skill already exists.', 'skill' => $existing]);
        }

        $ins = $pdo->prepare("INSERT INTO skills (name) VALUES (?)");
        $ins->execute([$name]);
        send_json(201, [
            'message' => 'Skill added.',
            'skill'   => ['id' => (int)$pdo->lastInsertId(), 'name' => $name],
        ]);
        break;

    default:
        send_json(405, ['error' => 'Method not allowed.']);
}