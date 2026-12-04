<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'bootstrap.php';

$email = strtolower(trim($argv[1] ?? ''));
$name = trim($argv[2] ?? '');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $name === '' || mb_strlen($name) > 120) {
    fwrite(STDERR, "Usage: php provision-admin.php <email> <display-name>\n");
    exit(2);
}

$db = api_db();
$db->beginTransaction();
try {
    $find = $db->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $find->execute([$email]);
    $userId = $find->fetchColumn();

    if (!$userId) {
        $password = getenv('ADMIN_INITIAL_PASSWORD') ?: '';
        if (strlen($password) < 12 || strlen($password) > 200) {
            throw new RuntimeException('Set ADMIN_INITIAL_PASSWORD to a password between 12 and 200 characters.');
        }

        $userId = api_uuid();
        $insert = $db->prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)');
        $insert->execute([$userId, $name, $email, password_hash($password, PASSWORD_DEFAULT)]);

        $stem = preg_replace('/[^a-z0-9._-]/', '', (string)strtok($email, '@')) ?: 'admin';
        $username = substr($stem, 0, 30) . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
        $profile = $db->prepare('INSERT INTO account_profiles (user_id, username) VALUES (?, ?)');
        $profile->execute([$userId, $username]);
        $member = $db->prepare('INSERT INTO user_roles (user_id, role) VALUES (?, ?)');
        $member->execute([$userId, 'member']);
    }

    $role = $db->prepare('INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, ?)');
    $role->execute([$userId, 'admin']);
    $db->commit();
    fwrite(STDOUT, "Administrator role provisioned for {$email}.\n");
} catch (Throwable $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
}
