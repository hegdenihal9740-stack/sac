<?php

declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . 'bootstrap.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'auth.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'sac.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'appthon.php';

function api_origin_allowed(): ?string
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? null;
    if (!is_string($origin) || $origin === '') {
        return null;
    }
    $allowed = api_config()['allowed_origins'] ?? [];
    $lanHosts = explode(',', getenv('SAC_LAN_HOSTS') ?: '');
    foreach ($lanHosts as $host) {
        $host = trim($host);
        if (filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) === false) {
            continue;
        }
        $octets = array_map('intval', explode('.', $host));
        $isPrivate = $octets[0] === 10
            || ($octets[0] === 172 && $octets[1] >= 16 && $octets[1] <= 31)
            || ($octets[0] === 192 && $octets[1] === 168);
        if ($isPrivate) {
            $allowed[] = 'http://' . $host . ':8080';
        }
    }
    if (!in_array($origin, $allowed, true)) {
        api_fail(403, 'This site is not allowed to use the API.');
    }
    return $origin;
}

function api_start_session(bool $appthon = false): void
{
    $GLOBALS['api_session_context'] = $appthon ? 'appthon' : 'sac';
    $settings = api_session_settings();
    $sameSite = $settings['same_site'] ?? 'Lax';
    if (!in_array($sameSite, ['Lax', 'Strict', 'None'], true)) {
        $sameSite = 'Lax';
    }
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
    if ($sameSite === 'None' && !$secure) {
        $sameSite = 'Lax';
    }
    session_name((string)($settings['name'] ?? 'SACSUITESESSID'));
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => (string)($settings['cookie_domain'] ?? ''),
        'secure' => $secure,
        'httponly' => true,
        'samesite' => $sameSite,
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_start();
    if ($appthon && isset($_SESSION['remember_until'])) {
        $_SESSION = [];
        session_regenerate_id(true);
        api_csrf_token();
    }
}

try {
    $origin = api_origin_allowed();
    header('Vary: Origin');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    header('Cache-Control: no-store');
    if ($origin !== null) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        header('Access-Control-Max-Age: 600');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $uriPath = is_string($uriPath) ? $uriPath : '/';
    $path = preg_replace('#^/api#', '', $uriPath);
    if (!is_string($path) || $path === '') {
        $path = '/';
    }
    if (str_starts_with($path, '/index.php/')) {
        $path = substr($path, strlen('/index.php'));
    }
    api_start_session(preg_match('#^/v1/appthon(?:/|$)#', $path) === 1);
    if (!preg_match('#^/v1(?:/|$)#', $path)) {
        api_fail(404, 'API route not found.');
    }
    $path = substr($path, 3) ?: '/';
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

    if ($method === 'GET' && preg_match('#^/(?:appthon/)?media/([a-f0-9-]{36})$#', $path, $matches)) {
        $stmt = api_db()->prepare('SELECT * FROM media_files WHERE id = ?');
        $stmt->execute([$matches[1]]);
        $media = $stmt->fetch();
        if (!$media) {
            api_fail(404, 'File not found.');
        }
        api_send_json_file($media);
    }

    $result = null;
    if (str_starts_with($path, '/auth')) {
        $result = auth_dispatch($method, substr($path, strlen('/auth')) ?: '/');
    } elseif (str_starts_with($path, '/sac')) {
        $result = sac_dispatch($method, substr($path, strlen('/sac')) ?: '/');
    } elseif (preg_match('#^/appthon(?:/|$)#', $path) === 1) {
        $appthonPath = substr($path, strlen('/appthon')) ?: '/';
        if (str_starts_with($appthonPath, '/auth')) {
            $result = auth_dispatch($method, substr($appthonPath, strlen('/auth')) ?: '/');
        } elseif (str_starts_with($appthonPath, '/sac')) {
            $result = sac_dispatch($method, substr($appthonPath, strlen('/sac')) ?: '/');
        } else {
            $result = appthon_dispatch($method, $appthonPath);
        }
    }
    if ($result === null) {
        api_fail(404, 'API route not found.');
    }
    api_json(200, $result);
} catch (ApiException $error) {
    api_json($error->status, ['error' => $error->getMessage()] + ($error->details ? ['details' => $error->details] : []));
} catch (Throwable $error) {
    error_log('[shared-api] ' . $error::class . ': ' . $error->getMessage());
    api_json(500, ['error' => 'The request could not be completed.']);
}
