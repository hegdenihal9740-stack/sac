<?php

declare(strict_types=1);

function auth_public_user(array $user): array
{
    return ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'roles' => $user['roles'] ?? []];
}

function auth_dispatch(string $method, string $path): array|null
{
    if ($method === 'GET' && $path === '/csrf') {
        return ['csrfToken' => api_csrf_token()];
    }

    if ($method === 'GET' && $path === '/me') {
        $user = api_current_user();
        return ['user' => $user ? auth_public_user($user) : null];
    }

    if ($method === 'POST' && $path === '/register') {
        api_require_csrf();
        api_rate_limit('register', 8, 3600);
        $body = api_read_json();
        $name = trim((string)($body['name'] ?? ''));
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if ($name === '' || mb_strlen($name) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 255) {
            api_fail(422, 'Enter a name and a valid email address.');
        }
        if (strlen($password) < 10 || strlen($password) > 200) {
            api_fail(422, 'Password must be at least 10 characters long.');
        }

        $id = api_uuid();
        $db = api_db();
        try {
            $db->beginTransaction();
            $insert = $db->prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)');
            $insert->execute([$id, $name, $email, password_hash($password, PASSWORD_DEFAULT)]);
            $role = $db->prepare('INSERT INTO user_roles (user_id, role) VALUES (?, ?)');
            $role->execute([$id, 'member']);
            $stem = strtolower((string)strtok($email, '@'));
            $stem = preg_replace('/[^a-z0-9._-]/', '', $stem) ?: 'member';
            $username = substr($stem, 0, 30) . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
            $profile = $db->prepare('INSERT INTO account_profiles (user_id, username) VALUES (?, ?)');
            $profile->execute([$id, $username]);
            $db->commit();
        } catch (PDOException $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            if ((string)$error->getCode() === '23000') {
                api_fail(409, 'An account with this email already exists.');
            }
            throw $error;
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = $id;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        return ['user' => ['id' => $id, 'name' => $name, 'email' => $email, 'roles' => ['member']], 'csrfToken' => api_csrf_token()];
    }

    if ($method === 'POST' && $path === '/login') {
        api_require_csrf();
        api_rate_limit('login', 10, 600);
        $body = api_read_json();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = is_string($body['password'] ?? null) ? $body['password'] : '';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
            api_fail(422, 'Enter your email and password.');
        }
        $stmt = api_db()->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($password, $row['password_hash'])) {
            api_fail(401, 'That email and password did not match an account.');
        }
        if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
            $update = api_db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
            $update->execute([password_hash($password, PASSWORD_DEFAULT), $row['id']]);
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = $row['id'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        $rolesStmt = api_db()->prepare('SELECT role FROM user_roles WHERE user_id = ? ORDER BY role');
        $rolesStmt->execute([$row['id']]);
        $roles = array_column($rolesStmt->fetchAll(), 'role');
        return ['user' => auth_public_user($row + ['roles' => $roles]), 'csrfToken' => api_csrf_token()];
    }

    if ($method === 'POST' && $path === '/change-password') {
        api_require_csrf();
        $user = api_require_user();
        api_rate_limit('change-password', 8, 3600);
        $body = api_read_json();
        $currentPassword = is_string($body['currentPassword'] ?? null) ? $body['currentPassword'] : '';
        $newPassword = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';
        if ($currentPassword === '' || strlen($currentPassword) > 200 || strlen($newPassword) < 10 || strlen($newPassword) > 200) {
            api_fail(422, 'Enter your current password and a new password of at least 10 characters.');
        }

        $stmt = api_db()->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
        $passwordHash = $stmt->fetchColumn();
        if (!is_string($passwordHash) || !password_verify($currentPassword, $passwordHash)) {
            api_fail(403, 'Your current password is incorrect.');
        }
        if (password_verify($newPassword, $passwordHash)) {
            api_fail(422, 'Choose a password you have not used before.');
        }

        $update = api_db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
        $update->execute([password_hash($newPassword, PASSWORD_DEFAULT), $user['id']]);
        session_regenerate_id(true);
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        return ['ok' => true, 'csrfToken' => api_csrf_token()];
    }

    if ($method === 'POST' && $path === '/logout') {
        api_require_csrf();
        $settings = api_session_settings();
        $params = session_get_cookie_params();
        setcookie((string)$settings['csrf_name'], '', [
            'expires' => time() - 42000,
            'path' => $params['path'] ?: '/',
            'domain' => $params['domain'] ?? '',
            'secure' => $params['secure'] ?? false,
            'httponly' => false,
            'samesite' => $params['samesite'] ?? 'Lax',
        ]);
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite'] ?? 'Lax',
            ]);
        }
        session_destroy();
        return ['ok' => true];
    }

    return null;
}
