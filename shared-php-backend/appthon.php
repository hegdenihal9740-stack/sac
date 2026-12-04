<?php

declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . 'email-worker.php';

function appthon_required_string(array $data, string $key, int $max, string $label): string
{
    $value = trim((string)($data[$key] ?? ''));
    if ($value === '' || mb_strlen($value) > $max) {
        api_fail(422, $label . ' is required and must be no more than ' . $max . ' characters.');
    }
    return $value;
}

function appthon_normalize_phone(string $value): string
{
    $digits = preg_replace('/\D/', '', $value) ?? '';
    return strlen($digits) > 10 && str_starts_with($digits, '91') ? substr($digits, -10) : $digits;
}

function appthon_valid_url(string $value, string $label): ?string
{
    $value = trim($value);
    if ($value === '') {
        return null;
    }
    if (strlen($value) > 500 || !filter_var($value, FILTER_VALIDATE_URL) || !in_array(strtolower((string)parse_url($value, PHP_URL_SCHEME)), ['http', 'https'], true)) {
        api_fail(422, 'Enter a valid ' . $label . ' link starting with http:// or https://.');
    }
    return $value;
}

function appthon_person_input(mixed $value, string $label): array
{
    if (!is_array($value)) {
        api_fail(422, $label . ' details are required.');
    }
    $name = appthon_required_string($value, 'name', 100, $label . ' name');
    $email = strtolower(appthon_required_string($value, 'email', 255, $label . ' email'));
    $phone = appthon_normalize_phone(appthon_required_string($value, 'phone', 24, $label . ' phone'));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^\d{10}$/', $phone)) {
        api_fail(422, 'Enter a valid ' . $label . ' email and 10-digit mobile number.');
    }
    if (($value['ugEligible'] ?? false) !== true) {
        api_fail(422, $label . ' must confirm current undergraduate enrollment.');
    }
    return [
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
        'college' => appthon_required_string($value, 'college', 160, $label . ' college'),
        'degree' => appthon_required_string($value, 'degree', 120, $label . ' degree'),
        'department' => appthon_required_string($value, 'department', 120, $label . ' department'),
        'year' => appthon_required_string($value, 'year', 40, $label . ' year'),
        'city' => appthon_required_string($value, 'city', 80, $label . ' city'),
        'state' => appthon_required_string($value, 'state', 80, $label . ' state'),
    ];
}

function appthon_validate_registration(array $body): array
{
    $leader = appthon_person_input($body['leader'] ?? null, 'Team leader');
    $partner = appthon_person_input($body['partner'] ?? null, 'Team member');
    if ($leader['email'] === $partner['email'] || $leader['phone'] === $partner['phone']) {
        api_fail(422, 'Team members must use different email addresses and mobile numbers.');
    }
    if (!is_array($body['project'] ?? null)) {
        api_fail(422, 'Project details are required.');
    }
    $projectInput = $body['project'];
    $problem = appthon_required_string($projectInput, 'problem', 2000, 'Problem statement');
    if (mb_strlen($problem) < 20) {
        api_fail(422, 'Problem statement must be at least 20 characters.');
    }
    $stage = appthon_required_string($projectInput, 'stage', 60, 'Development stage');
    if (!in_array($stage, ['Idea', 'Prototype', 'MVP / Working Product', 'Launched / Live Users'], true)) {
        api_fail(422, 'Choose a valid development stage.');
    }
    if (($body['rulesAccepted'] ?? false) !== true || ($body['consent'] ?? false) !== true) {
        api_fail(422, 'Accept the rules and privacy notice to register.');
    }
    return [
        'leader' => $leader,
        'partner' => $partner,
        'project' => [
            'title' => appthon_required_string($projectInput, 'title', 150, 'Project title'),
            'problem' => $problem,
            'description' => appthon_required_string($projectInput, 'description', 4000, 'Project description'),
            'innovation' => appthon_required_string($projectInput, 'innovation', 2000, 'Innovation and uniqueness'),
            'technology' => appthon_required_string($projectInput, 'technology', 500, 'Technology used'),
            'stage' => $stage,
            'demo' => appthon_valid_url((string)($projectInput['demo'] ?? ''), 'project demonstration'),
        ],
    ];
}

function appthon_generate_code(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = 'APX-';
    for ($index = 0; $index < 6; $index++) {
        $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return $code;
}

function appthon_find_team(string $code, ?string $email = null): ?array
{
    $stmt = api_db()->prepare('SELECT * FROM appthon_registrations WHERE registration_code = ? LIMIT 1');
    $stmt->execute([strtoupper(trim($code))]);
    $team = $stmt->fetch();
    if (!$team || in_array($team['status'], ['withdrawn', 'disqualified'], true)) {
        return null;
    }
    if ($email !== null && !hash_equals(strtolower($team['leader_email']), strtolower(trim($email))) && !hash_equals(strtolower($team['partner_email']), strtolower(trim($email)))) {
        return null;
    }
    return $team;
}

function appthon_queue_email(string $kind, string $email, string $subject, string $body, string $registrationId): void
{
    $stmt = api_db()->prepare(
        'INSERT INTO appthon_email_queue (id, kind, to_email, subject, body, registration_id) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([api_uuid(), $kind, $email, $subject, $body, $registrationId]);
}

function appthon_queue_registration_approval_email(array $registration): void
{
    $code = (string)$registration['registration_code'];
    $title = (string)($registration['project_title'] ?? $registration['title'] ?? 'your project');
    $settings = appthon_public_settings()['settings'];
    $readSetting = static fn(string $key): string => trim((string)($settings[$key] ?? '')) ?: 'To be announced';
    $formatDate = static function (string $key) use ($readSetting): string {
        $value = $readSetting($key);
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        return $date && $date->format('Y-m-d') === $value ? $date->format('F j, Y') : $value;
    };
    $kind = 'registration_approval';
    $subject = 'APPTHON registration approved — ' . $code;
    $body = 'Your APPTHON team registration for "' . $title . '" (Registration ID ' . $code . ') has been approved. Keep this ID for future updates.';
    $eventTime = $readSetting('eventTime');
    $body .= "\n\nEVENT DETAILS\n"
        . 'Event date: ' . $formatDate('eventDate') . "\n"
        . 'Event and reporting time: ' . $eventTime . "\n"
        . 'Venue: ' . $readSetting('venue') . "\n"
        . 'Address: ' . $readSetting('address') . "\n"
        . "Directions: https://share.google/es4qz8SniGF74uNDD\n"
        . 'Project submission deadline: ' . $formatDate('submissionDeadline') . "\n"
        . 'Questions: ' . $readSetting('contactEmail');
    if ($eventTime === 'To be announced') {
        $body .= "\nWe will share confirmed event timings when they are available.";
    }

    $email = strtolower(trim((string)$registration['leader_email']));
    appthon_queue_email($kind, $email, $subject, $body, (string)$registration['id']);
}

function appthon_public_settings(): array
{
    $stmt = api_db()->query('SELECT `key`, `value` FROM appthon_settings');
    $settings = [];
    foreach ($stmt->fetchAll() as $row) {
        $settings[$row['key']] = $row['value'];
    }
    return ['settings' => $settings];
}

function appthon_public_announcements(): array
{
    $stmt = api_db()->prepare('SELECT id, title, body, pinned, created_at FROM appthon_announcements WHERE published = 1 ORDER BY pinned DESC, created_at DESC LIMIT 20');
    $stmt->execute();
    return ['items' => array_map(static fn($row) => [
        'id' => $row['id'], 'title' => $row['title'], 'body' => $row['body'],
        'pinned' => (bool)$row['pinned'], 'created_at' => $row['created_at'],
    ], $stmt->fetchAll())];
}

function appthon_create_registration(array $body): array
{
    $data = appthon_validate_registration($body);
    $leader = $data['leader'];
    $partner = $data['partner'];
    $db = api_db();
    $db->beginTransaction();
    try {
        $contacts = $db->prepare('SELECT registration_id FROM appthon_participants WHERE email IN (?, ?) OR phone IN (?, ?) LIMIT 1');
        $contacts->execute([$leader['email'], $partner['email'], $leader['phone'], $partner['phone']]);
        if ($contacts->fetch()) {
            $db->rollBack();
            return ['ok' => false, 'duplicate' => true, 'error' => 'One of these email addresses or mobile numbers is already part of a registered team. Each person can be in one team only.'];
        }

        api_rate_limit('appthon-register', 60, 3600);
        $registrationId = api_uuid();
        $code = '';
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $candidate = appthon_generate_code();
            $check = $db->prepare('SELECT 1 FROM appthon_registrations WHERE registration_code = ?');
            $check->execute([$candidate]);
            if (!$check->fetchColumn()) {
                $code = $candidate;
                break;
            }
        }
        if ($code === '') {
            throw new RuntimeException('Could not generate a unique registration code.');
        }
        $now = gmdate('Y-m-d H:i:s');
        $p = $data['project'];
        $insert = $db->prepare(
            'INSERT INTO appthon_registrations (' .
            'id, registration_code, leader_name, leader_email, leader_phone, leader_college, leader_degree, leader_department, leader_year, leader_city, leader_state, leader_ug_eligible, ' .
            'partner_name, partner_email, partner_phone, partner_college, partner_degree, partner_department, partner_year, partner_city, partner_state, partner_ug_eligible, ' .
            'project_title, problem_statement, project_description, innovation, technology, development_stage, demo_link, consent, rules_accepted, rules_accepted_at, consent_at' .
            ') VALUES (' . implode(',', array_fill(0, 33, '?')) . ')'
        );
        $insert->execute([
            $registrationId, $code,
            $leader['name'], $leader['email'], $leader['phone'], $leader['college'], $leader['degree'], $leader['department'], $leader['year'], $leader['city'], $leader['state'], 1,
            $partner['name'], $partner['email'], $partner['phone'], $partner['college'], $partner['degree'], $partner['department'], $partner['year'], $partner['city'], $partner['state'], 1,
            $p['title'], $p['problem'], $p['description'], $p['innovation'], $p['technology'], $p['stage'], $p['demo'], 1, 1, $now, $now,
        ]);
        $participant = $db->prepare('INSERT INTO appthon_participants (registration_id, role, email, phone) VALUES (?, ?, ?, ?)');
        $participant->execute([$registrationId, 'leader', $leader['email'], $leader['phone']]);
        $participant->execute([$registrationId, 'partner', $partner['email'], $partner['phone']]);
        $subject = 'APPTHON registration received — ' . $code;
        $message = 'Your team registration for "' . $p['title'] . '" has been received. Your registration ID is ' . $code . '. Keep it safe for project submissions.';
        appthon_queue_email('registration_confirmation', $leader['email'], $subject, $message, $registrationId);
        appthon_queue_email('registration_confirmation', $partner['email'], $subject, $message, $registrationId);
        $db->commit();
        return ['ok' => true, 'code' => $code, 'title' => $p['title'], 'leaderName' => $leader['name'], 'partnerName' => $partner['name'], 'stage' => $p['stage'], 'emailQueued' => true];
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        if ($error instanceof PDOException && (string)$error->getCode() === '23000') {
            return ['ok' => false, 'duplicate' => true, 'error' => 'One of these email addresses or mobile numbers is already part of a registered team.'];
        }
        throw $error;
    }
}

function appthon_verified_team_payload(array $team, bool $alreadySubmitted): array
{
    return [
        'id' => $team['id'],
        'code' => $team['registration_code'],
        'title' => $team['project_title'],
        'leaderName' => $team['leader_name'],
        'partnerName' => $team['partner_name'],
        'alreadySubmitted' => $alreadySubmitted,
    ];
}

function appthon_project_by_registration(string $registrationId): ?array
{
    $stmt = api_db()->prepare('SELECT * FROM appthon_projects WHERE registration_id = ? LIMIT 1');
    $stmt->execute([$registrationId]);
    return $stmt->fetch() ?: null;
}

function appthon_dispatch(string $method, string $path): array|null
{
    if ($method === 'GET' && $path === '/public/settings') {
        return appthon_public_settings();
    }
    if ($method === 'GET' && $path === '/public/announcements') {
        return appthon_public_announcements();
    }
    if ($method === 'POST' && $path === '/registrations') {
        return appthon_create_registration(api_read_json());
    }
    if ($method === 'POST' && $path === '/teams/verify') {
        api_rate_limit('appthon-team-verify', 60, 600);
        $body = api_read_json();
        $code = strtoupper(trim((string)($body['code'] ?? '')));
        $email = strtolower(trim((string)($body['email'] ?? '')));
        if (!preg_match('/^APX-[A-Z0-9]{6}$/', $code) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            api_fail(422, 'Enter a valid registration ID and email address.');
        }
        $team = appthon_find_team($code, $email);
        if (!$team) {
            return ['ok' => false, 'error' => "We couldn't find a registration with that ID and email. Check both and try again."];
        }
        $project = appthon_project_by_registration($team['id']);
        if ($project) {
            return ['ok' => false, 'error' => 'This team has already submitted a project. Only one submission is allowed per team.'];
        }
        $_SESSION['verified_registration_id'] = $team['id'];
        return ['ok' => true, 'code' => $team['registration_code'], 'title' => $team['project_title'], 'leaderName' => $team['leader_name'], 'partnerName' => $team['partner_name']];
    }
    if ($method === 'POST' && $path === '/submissions/lookup') {
        api_rate_limit('appthon-submission-lookup', 20, 600);
        $body = api_read_json();
        $code = strtoupper(trim((string)($body['code'] ?? '')));
        if (!preg_match('/^APX-[A-Z0-9]{6}$/', $code)) {
            api_fail(422, 'Registration ID looks like APX-XXXXXX.');
        }
        $team = appthon_find_team($code);
        if (!$team) {
            return ['ok' => false, 'error' => 'Registration ID not found. Please check your ID and try again.'];
        }
        $project = appthon_project_by_registration($team['id']);
        $_SESSION['verified_registration_id'] = $team['id'];
        return [
            'ok' => true,
            'team' => [
                'code' => $team['registration_code'], 'leaderName' => $team['leader_name'], 'partnerName' => $team['partner_name'],
                'college' => $team['leader_college'], 'partnerCollege' => $team['partner_college'], 'title' => $team['project_title'],
            ],
            'submitted' => $project ? ['at' => $project['submitted_at'], 'fileCount' => count(api_decode($project['files_json']))] : null,
        ];
    }
    if ($method === 'POST' && $path === '/registration-files') {
        $code = strtoupper(trim((string)($_POST['code'] ?? '')));
        $email = strtolower(trim((string)($_POST['email'] ?? '')));
        $role = (string)($_POST['role'] ?? '');
        if (!in_array($role, ['leader-photo', 'leader-id', 'partner-photo', 'partner-id'], true)) {
            api_fail(422, 'Choose a valid registration document type.');
        }
        $team = appthon_find_team($code, $email);
        if (!$team) {
            api_fail(403, 'Registration could not be verified.');
        }
        api_rate_limit('appthon-registration-files', 48, 600);
        $allowed = [
            'pdf' => ['application/pdf'],
            'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'],
            'png' => ['image/png'], 'webp' => ['image/webp'],
        ];
        if (str_ends_with($role, '-photo')) {
            unset($allowed['pdf']);
        }
        $media = api_store_upload($_FILES['file'] ?? [], 'appthon-registration', null, false, $allowed, 5 * 1024 * 1024, $team['id']);
        $stmt = api_db()->prepare(
            'INSERT INTO appthon_registration_files (id, registration_id, role, media_id) VALUES (?, ?, ?, ?) ' .
            'ON DUPLICATE KEY UPDATE media_id = VALUES(media_id), created_at = CURRENT_TIMESTAMP'
        );
        $stmt->execute([api_uuid(), $team['id'], $role, $media['id']]);
        return ['ok' => true, 'file' => ['role' => $role, 'name' => $media['name'], 'path' => $media['id'], 'size' => $media['size'], 'type' => $media['mime']]];
    }
    if ($method === 'POST' && $path === '/project-files') {
        api_rate_limit('appthon-project-files', 20, 600);
        $code = strtoupper(trim((string)($_POST['code'] ?? '')));
        $email = isset($_POST['email']) ? strtolower(trim((string)$_POST['email'])) : null;
        $team = appthon_find_team($code, $email);
        if (!$team || appthon_project_by_registration($team['id'])) {
            api_fail(403, 'Registration could not be verified or has already submitted a project.');
        }
        $allowed = [
            'pdf' => ['application/pdf'],
            'doc' => ['application/msword'], 'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
            'ppt' => ['application/vnd.ms-powerpoint'], 'pptx' => ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
            'zip' => ['application/zip', 'application/x-zip-compressed', 'application/x-zip'],
            'png' => ['image/png'], 'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'],
            'mp4' => ['video/mp4'], 'mov' => ['video/quicktime'],
        ];
        $media = api_store_upload($_FILES['file'] ?? [], 'appthon-project', null, false, $allowed, 10 * 1024 * 1024, $team['id']);
        $_SESSION['verified_registration_id'] = $team['id'];
        return ['ok' => true, 'file' => ['name' => $media['name'], 'size' => $media['size'], 'type' => $media['mime'], 'path' => $media['id']]];
    }
    if ($method === 'POST' && $path === '/submissions/finalize') {
        api_rate_limit('appthon-submit', 8, 3600);
        $body = api_read_json();
        $code = strtoupper(trim((string)($body['code'] ?? '')));
        $team = appthon_find_team($code);
        if (!$team) {
            return ['ok' => false, 'error' => 'Registration ID not found. Please check your ID and try again.'];
        }
        if (appthon_project_by_registration($team['id'])) {
            return ['ok' => false, 'error' => 'This team has already submitted its final project.'];
        }
        if (($body['acknowledged'] ?? false) !== true) {
            api_fail(422, 'Please confirm these are your final project materials.');
        }
        $files = $body['files'] ?? null;
        if (!is_array($files) || count($files) < 1 || count($files) > 5) {
            api_fail(422, 'Add between one and five project files.');
        }
        $safeFiles = [];
        $mediaIds = [];
        foreach ($files as $file) {
            if (!is_array($file) || !preg_match('/^[a-f0-9-]{36}$/', (string)($file['path'] ?? ''))) {
                api_fail(422, 'One or more project uploads are invalid.');
            }
            $stmt = api_db()->prepare('SELECT id, original_name, mime_type, size_bytes, registration_id, purpose FROM media_files WHERE id = ?');
            $stmt->execute([$file['path']]);
            $media = $stmt->fetch();
            if (!$media || $media['registration_id'] !== $team['id'] || $media['purpose'] !== 'appthon-project' || (int)$media['size_bytes'] > 10 * 1024 * 1024) {
                api_fail(422, 'A project file could not be verified. Upload it again.');
            }
            $safeFiles[] = ['name' => $media['original_name'], 'size' => (int)$media['size_bytes'], 'type' => $media['mime_type'], 'path' => $media['id']];
            $mediaIds[] = $media['id'];
        }
        $demo = appthon_valid_url((string)($body['demo'] ?? ''), 'project demonstration');
        $id = api_uuid();
        $db = api_db();
        $db->beginTransaction();
        try {
            $insert = $db->prepare(
                'INSERT INTO appthon_projects (id, registration_id, registration_code, title, description, demo_url, files_json, acknowledged, acknowledged_at) ' .
                'VALUES (?, ?, ?, ?, ?, ?, ?, 1, UTC_TIMESTAMP())'
            );
            $insert->execute([$id, $team['id'], $team['registration_code'], $team['project_title'], $team['project_description'], $demo, json_encode($safeFiles, JSON_UNESCAPED_SLASHES)]);
            $update = $db->prepare('UPDATE media_files SET project_id = ? WHERE id = ? AND registration_id = ?');
            foreach ($mediaIds as $mediaId) {
                $update->execute([$id, $mediaId, $team['id']]);
            }
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            if ($error instanceof PDOException && (string)$error->getCode() === '23000') {
                return ['ok' => false, 'error' => 'This team has already submitted its final project.'];
            }
            throw $error;
        }
        return ['ok' => true, 'receipt' => [
            'id' => $id, 'code' => $team['registration_code'], 'leaderName' => $team['leader_name'],
            'partnerName' => $team['partner_name'], 'title' => $team['project_title'],
            'submittedAt' => gmdate('c'), 'fileCount' => count($safeFiles),
        ]];
    }

    return appthon_admin_dispatch($method, $path);
}

function appthon_admin_data(): array
{
    $db = api_db();
    $registrations = $db->query('SELECT * FROM appthon_registrations ORDER BY created_at DESC LIMIT 3000')->fetchAll();
    $projects = $db->query('SELECT * FROM appthon_projects ORDER BY submitted_at DESC LIMIT 3000')->fetchAll();
    $judges = $db->query('SELECT * FROM appthon_judges ORDER BY created_at')->fetchAll();
    $assignments = $db->query('SELECT judge_id, project_id FROM appthon_judge_assignments')->fetchAll();
    $evaluations = $db->query('SELECT * FROM appthon_evaluations')->fetchAll();
    $emails = $db->query('SELECT * FROM appthon_email_queue ORDER BY created_at DESC LIMIT 1000')->fetchAll();
    $announcements = $db->query('SELECT * FROM appthon_announcements ORDER BY created_at DESC')->fetchAll();
    $settings = $db->query('SELECT `key`, `value` FROM appthon_settings')->fetchAll();
    $mail = api_config()['mail'] ?? [];
    $status = static fn($value) => in_array($value, ['approved', 'rejected'], true) ? $value : 'pending';

    $mappedRegistrations = array_map(static function ($row) use ($status) {
        return [
            'id' => $row['id'], 'code' => $row['registration_code'], 'status' => $status($row['status']),
            'rawStatus' => $row['status'], 'createdAt' => $row['created_at'], 'category' => 'Social Impact',
            'leader' => [
                'name' => $row['leader_name'], 'email' => $row['leader_email'], 'phone' => $row['leader_phone'],
                'college' => $row['leader_college'], 'degree' => $row['leader_degree'], 'department' => $row['leader_department'],
                'year' => $row['leader_year'], 'city' => $row['leader_city'], 'state' => $row['leader_state'],
                'ugEligible' => (bool)$row['leader_ug_eligible'], 'role' => 'Team Leader',
            ],
            'partner' => [
                'name' => $row['partner_name'], 'email' => $row['partner_email'], 'phone' => $row['partner_phone'],
                'college' => $row['partner_college'], 'degree' => $row['partner_degree'], 'department' => $row['partner_department'],
                'year' => $row['partner_year'], 'city' => $row['partner_city'], 'state' => $row['partner_state'],
                'ugEligible' => (bool)$row['partner_ug_eligible'], 'role' => 'Team Member',
            ],
            'project' => [
                'title' => $row['project_title'], 'problem' => $row['problem_statement'], 'description' => $row['project_description'],
                'innovation' => $row['innovation'], 'technology' => $row['technology'], 'stage' => $row['development_stage'], 'demo' => $row['demo_link'],
            ],
            'leaderPresent' => $row['leader_present'] === null ? null : (bool)$row['leader_present'],
            'partnerPresent' => $row['partner_present'] === null ? null : (bool)$row['partner_present'],
            'attendanceAt' => $row['attendance_at'],
            'rulesAccepted' => (bool)$row['rules_accepted'], 'rulesAcceptedAt' => $row['rules_accepted_at'],
            'consent' => (bool)$row['consent'], 'consentAt' => $row['consent_at'],
        ];
    }, $registrations);

    $mappedProjects = array_map(static fn($row) => [
        'id' => $row['id'], 'registrationId' => $row['registration_id'], 'code' => $row['registration_code'],
        'title' => $row['title'], 'description' => $row['description'], 'demoUrl' => $row['demo_url'],
        'videoUrl' => $row['video_url'], 'status' => $row['status'], 'submittedAt' => $row['submitted_at'],
        'acknowledged' => (bool)$row['acknowledged'], 'acknowledgedAt' => $row['acknowledged_at'],
        'files' => api_decode($row['files_json']),
    ], $projects);

    $mappedEvaluations = array_map(static function ($row) {
        $scores = [
            'social_impact' => (int)$row['social_impact'], 'innovation' => (int)$row['innovation'],
            'problem_solving' => (int)$row['problem_solving'], 'functional' => (int)$row['functional'],
            'ui_ux' => (int)$row['ui_ux'], 'technical' => (int)$row['technical'], 'presentation' => (int)$row['presentation'],
        ];
        return [
            'id' => $row['id'], 'projectId' => $row['project_id'], 'judgeId' => $row['judge_id'],
            'scores' => $scores, 'total' => array_sum($scores), 'comments' => $row['comments'], 'updatedAt' => $row['updated_at'],
        ];
    }, $evaluations);

    return [
        'registrations' => $mappedRegistrations,
        'projects' => $mappedProjects,
        'judges' => array_map(static fn($row) => [
            'id' => $row['id'], 'name' => $row['name'], 'email' => $row['email'], 'affiliation' => $row['affiliation'], 'notes' => $row['notes'],
        ], $judges),
        'assignments' => array_map(static fn($row) => ['judgeId' => $row['judge_id'], 'projectId' => $row['project_id']], $assignments),
        'evaluations' => $mappedEvaluations,
        'emails' => array_map(static fn($row) => [
            'id' => $row['id'], 'kind' => $row['kind'], 'to' => $row['to_email'], 'subject' => $row['subject'],
            'registrationId' => $row['registration_id'], 'status' => $row['status'], 'createdAt' => $row['created_at'],
            'sentAt' => $row['sent_at'], 'error' => $row['error_details'],
        ], $emails),
        'announcements' => array_map(static fn($row) => [
            'id' => $row['id'], 'title' => $row['title'], 'body' => $row['body'], 'pinned' => (bool)$row['pinned'],
            'published' => (bool)$row['published'], 'createdAt' => $row['created_at'],
        ], $announcements),
        'settings' => array_column($settings, 'value', 'key'),
        'emailDelivery' => [
            'enabled' => !empty($mail['enabled']),
            'senderConfigured' => filter_var((string)($mail['from'] ?? ''), FILTER_VALIDATE_EMAIL) !== false,
            'resendConfigured' => trim((string)($mail['resend_api_key'] ?? '')) !== '',
        ],
    ];
}

function appthon_admin_dispatch(string $method, string $path): array|null
{
    if ($method === 'GET' && $path === '/admin/whoami') {
        $user = api_current_user();
        return ['isAdmin' => $user !== null && in_array('admin', $user['roles'], true)];
    }

    if ($method === 'GET' && $path === '/admin/data') {
        api_require_role('admin');
        return appthon_admin_data();
    }

    if ($method === 'GET' && $path === '/admin/audit') {
        api_require_role('admin');
        $stmt = api_db()->query('SELECT id, actor_email, action, target_type, target_id, details_json, created_at FROM audit_log ORDER BY created_at DESC LIMIT 300');
        return array_map(static fn($row) => [
            'id' => $row['id'], 'actor' => $row['actor_email'], 'action' => $row['action'],
            'targetType' => $row['target_type'], 'targetId' => $row['target_id'],
            'details' => $row['details_json'] === '{}' ? '' : $row['details_json'], 'createdAt' => $row['created_at'],
        ], $stmt->fetchAll());
    }

    if ($method === 'POST' && $path === '/admin/registration-status') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['id'] ?? '');
        $status = (string)($body['status'] ?? '');
        if (!preg_match('/^[a-f0-9-]{36}$/', $id) || !in_array($status, ['pending', 'approved', 'rejected'], true)) {
            api_fail(422, 'Invalid registration status update.');
        }
        $db = api_db();
        $read = $db->prepare('SELECT id, registration_code, status, leader_email, partner_email, project_title FROM appthon_registrations WHERE id = ?');
        $read->execute([$id]);
        $before = $read->fetch();
        if (!$before) {
            api_fail(404, 'Registration not found.');
        }
        $db->beginTransaction();
        try {
            $update = $db->prepare('UPDATE appthon_registrations SET status = ? WHERE id = ?');
            $update->execute([$status, $id]);
            if ($status === 'approved' && $before['status'] !== 'approved') {
                appthon_queue_registration_approval_email($before);
            }
            api_audit($user, 'registration.status', 'registration', $before['registration_code'], ['from' => $before['status'], 'to' => $status]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/registrations-status') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $ids = $body['ids'] ?? null;
        $status = (string)($body['status'] ?? '');
        if (!is_array($ids) || count($ids) < 1 || count($ids) > 100 || count(array_unique($ids)) !== count($ids) ||
            !in_array($status, ['pending', 'approved', 'rejected'], true) ||
            array_filter($ids, static fn($id) => !is_string($id) || !preg_match('/^[a-f0-9-]{36}$/', $id))) {
            api_fail(422, 'Select up to 100 unique registrations and a valid status.');
        }
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $db = api_db();
        $read = $db->prepare("SELECT id, registration_code, status, leader_email, partner_email, project_title FROM appthon_registrations WHERE id IN ($placeholders)");
        $read->execute($ids);
        $before = $read->fetchAll();
        if (count($before) !== count($ids)) {
            api_fail(404, 'One or more selected registrations could not be found.');
        }
        $db->beginTransaction();
        try {
            $update = $db->prepare("UPDATE appthon_registrations SET status = ? WHERE id IN ($placeholders)");
            $update->execute(array_merge([$status], $ids));
            if ($status === 'approved') {
                foreach ($before as $registration) {
                    if ($registration['status'] !== 'approved') {
                        appthon_queue_registration_approval_email($registration);
                    }
                }
            }
            api_audit($user, 'registration.bulk_status', 'registration', null, [
                'count' => count($before), 'to' => $status,
                'registrations' => array_map(static fn($row) => ['code' => $row['registration_code'], 'from' => $row['status']], $before),
            ]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/attendance') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['id'] ?? '');
        $who = (string)($body['who'] ?? '');
        $present = $body['present'] ?? null;
        if (!preg_match('/^[a-f0-9-]{36}$/', $id) || !in_array($who, ['leader', 'partner'], true) ||
            ($present !== null && !is_bool($present))) {
            api_fail(422, 'Invalid attendance update.');
        }
        $column = $who === 'leader' ? 'leader_present' : 'partner_present';
        $stmt = api_db()->prepare("UPDATE appthon_registrations SET $column = ?, attendance_at = UTC_TIMESTAMP() WHERE id = ?");
        $stmt->execute([$present === null ? null : (int)$present, $id]);
        if ($stmt->rowCount() === 0) {
            $check = api_db()->prepare('SELECT registration_code FROM appthon_registrations WHERE id = ?');
            $check->execute([$id]);
            if (!$check->fetch()) {
                api_fail(404, 'Registration not found.');
            }
        }
        api_audit($user, 'registration.attendance', 'registration', $id, ['who' => $who, 'present' => $present]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/project-status') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['id'] ?? '');
        $status = (string)($body['status'] ?? '');
        if (!preg_match('/^[a-f0-9-]{36}$/', $id) || !in_array($status, ['pending', 'approved', 'rejected'], true)) {
            api_fail(422, 'Invalid project status update.');
        }
        $read = api_db()->prepare(
            'SELECT registration_id AS id, registration_code, status FROM appthon_projects WHERE id = ?'
        );
        $read->execute([$id]);
        $before = $read->fetch();
        if (!$before) {
            api_fail(404, 'Project not found.');
        }
        $db = api_db();
        $db->beginTransaction();
        try {
            $update = $db->prepare('UPDATE appthon_projects SET status = ? WHERE id = ?');
            $update->execute([$status, $id]);
            api_audit($user, 'project.status', 'project', $before['registration_code'], ['from' => $before['status'], 'to' => $status]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/registration-documents') {
        api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['registrationId'] ?? '');
        if (!preg_match('/^[a-f0-9-]{36}$/', $id)) {
            api_fail(422, 'Invalid registration.');
        }
        $stmt = api_db()->prepare('SELECT role FROM appthon_registration_files WHERE registration_id = ?');
        $stmt->execute([$id]);
        $available = array_fill_keys(array_column($stmt->fetchAll(), 'role'), true);
        return ['documents' => array_map(static fn($role, $label) => [
            'role' => $role, 'label' => $label, 'available' => isset($available[$role]),
        ], ['leader-photo', 'leader-id', 'partner-photo', 'partner-id'], ['Team leader photo', 'Team leader college ID', 'Team member photo', 'Team member college ID'])];
    }

    if ($method === 'POST' && $path === '/admin/registration-document-url') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['registrationId'] ?? '');
        $role = (string)($body['role'] ?? '');
        if (!preg_match('/^[a-f0-9-]{36}$/', $id) || !in_array($role, ['leader-photo', 'leader-id', 'partner-photo', 'partner-id'], true)) {
            api_fail(422, 'Invalid registration document request.');
        }
        $stmt = api_db()->prepare(
            'SELECT f.media_id, r.registration_code FROM appthon_registration_files f ' .
            'JOIN appthon_registrations r ON r.id = f.registration_id WHERE f.registration_id = ? AND f.role = ?'
        );
        $stmt->execute([$id, $role]);
        $row = $stmt->fetch();
        if (!$row) {
            return ['ok' => false, 'error' => 'This document has not been uploaded.'];
        }
        api_audit($user, 'registration.document.open', 'registration', $row['registration_code'], ['role' => $role]);
        return ['ok' => true, 'url' => api_media_url($row['media_id'])];
    }

    if ($method === 'POST' && $path === '/admin/project-file-url') {
        api_require_role('admin');
        $body = api_read_json();
        $projectId = (string)($body['projectId'] ?? '');
        $mediaId = (string)($body['path'] ?? '');
        if (!preg_match('/^[a-f0-9-]{36}$/', $projectId) || !preg_match('/^[a-f0-9-]{36}$/', $mediaId)) {
            return ['ok' => false, 'error' => "That file isn't part of this submission."];
        }
        $stmt = api_db()->prepare(
            'SELECT m.id FROM appthon_projects p JOIN media_files m ON m.project_id = p.id ' .
            'WHERE p.id = ? AND m.id = ? AND m.purpose = ?'
        );
        $stmt->execute([$projectId, $mediaId, 'appthon-project']);
        if (!$stmt->fetch()) {
            return ['ok' => false, 'error' => "That file isn't part of this submission."];
        }
        return ['ok' => true, 'url' => api_media_url($mediaId)];
    }

    if ($method === 'POST' && $path === '/admin/judges') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = is_string($body['id'] ?? null) && preg_match('/^[a-f0-9-]{36}$/', $body['id']) ? $body['id'] : null;
        $name = appthon_required_string($body, 'name', 120, 'Judge name');
        $email = strtolower(trim((string)($body['email'] ?? '')));
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            api_fail(422, 'Enter a valid judge email address.');
        }
        $affiliation = mb_substr(trim((string)($body['affiliation'] ?? '')), 0, 200);
        $notes = mb_substr(trim((string)($body['notes'] ?? '')), 0, 1000);
        if ($id) {
            $stmt = api_db()->prepare('UPDATE appthon_judges SET name = ?, email = ?, affiliation = ?, notes = ? WHERE id = ?');
            $stmt->execute([$name, $email ?: null, $affiliation ?: null, $notes ?: null, $id]);
            if ($stmt->rowCount() === 0) {
                $check = api_db()->prepare('SELECT id FROM appthon_judges WHERE id = ?');
                $check->execute([$id]);
                if (!$check->fetch()) {
                    api_fail(404, 'Judge not found.');
                }
            }
        } else {
            $id = api_uuid();
            $stmt = api_db()->prepare('INSERT INTO appthon_judges (id, name, email, affiliation, notes) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$id, $name, $email ?: null, $affiliation ?: null, $notes ?: null]);
        }
        api_audit($user, 'judge.save', 'judge', $id, ['name' => $name]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/judges/delete') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['id'] ?? '');
        $scores = api_db()->prepare('SELECT COUNT(*) FROM appthon_evaluations WHERE judge_id = ?');
        $scores->execute([$id]);
        if ((int)$scores->fetchColumn() > 0) {
            return ['ok' => false, 'error' => "This judge has saved scores, so they can't be removed."];
        }
        $stmt = api_db()->prepare('DELETE FROM appthon_judges WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            api_fail(404, 'Judge not found.');
        }
        api_audit($user, 'judge.delete', 'judge', $id);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/assignment') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $judgeId = (string)($body['judgeId'] ?? '');
        $projectId = (string)($body['projectId'] ?? '');
        $assigned = ($body['assigned'] ?? false) === true;
        if (!preg_match('/^[a-f0-9-]{36}$/', $judgeId) || !preg_match('/^[a-f0-9-]{36}$/', $projectId)) {
            api_fail(422, 'Invalid judge assignment.');
        }
        if ($assigned) {
            $stmt = api_db()->prepare('INSERT IGNORE INTO appthon_judge_assignments (judge_id, project_id) VALUES (?, ?)');
            $stmt->execute([$judgeId, $projectId]);
        } else {
            $stmt = api_db()->prepare('DELETE FROM appthon_judge_assignments WHERE judge_id = ? AND project_id = ?');
            $stmt->execute([$judgeId, $projectId]);
        }
        api_audit($user, $assigned ? 'judge.assign' : 'judge.unassign', 'project', $projectId, ['judgeId' => $judgeId]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/evaluations') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $projectId = (string)($body['projectId'] ?? '');
        $judgeId = (string)($body['judgeId'] ?? '');
        $maxima = ['social_impact' => 25, 'innovation' => 15, 'problem_solving' => 15, 'functional' => 15, 'ui_ux' => 10, 'technical' => 10, 'presentation' => 10];
        $scores = [];
        foreach ($maxima as $key => $maximum) {
            $score = filter_var($body[$key] ?? null, FILTER_VALIDATE_INT);
            if ($score === false || $score < 0 || $score > $maximum) {
                api_fail(422, 'Score values are outside the allowed range.');
            }
            $scores[$key] = $score;
        }
        if (!preg_match('/^[a-f0-9-]{36}$/', $projectId) || !preg_match('/^[a-f0-9-]{36}$/', $judgeId)) {
            api_fail(422, 'Invalid evaluation.');
        }
        $comments = mb_substr(trim((string)($body['comments'] ?? '')), 0, 4000);
        $id = api_uuid();
        $stmt = api_db()->prepare(
            'INSERT INTO appthon_evaluations (id, project_id, judge_id, social_impact, innovation, problem_solving, functional, ui_ux, technical, presentation, total, comments) ' .
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE ' .
            'social_impact = VALUES(social_impact), innovation = VALUES(innovation), problem_solving = VALUES(problem_solving), functional = VALUES(functional), ' .
            'ui_ux = VALUES(ui_ux), technical = VALUES(technical), presentation = VALUES(presentation), total = VALUES(total), comments = VALUES(comments)'
        );
        $stmt->execute([$id, $projectId, $judgeId, ...array_values($scores), array_sum($scores), $comments ?: null]);
        api_audit($user, 'score.save', 'project', $projectId, ['judgeId' => $judgeId, 'total' => array_sum($scores)]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/settings') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $values = $body['values'] ?? null;
        $keys = ['regOpen','regClose','submissionDeadline','shortlistDate','eventDate','eventTime','finalDate','awardDate','venue','registrationFee','firstPrize','secondPrize','institution','address','facultyCoordinator','facultyPhone','contactEmail','studentCoordinators','contactPhone'];
        if (!is_array($values)) {
            api_fail(422, 'Settings must be an object.');
        }
        $stmt = api_db()->prepare('INSERT INTO appthon_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)');
        $saved = [];
        foreach ($values as $key => $value) {
            if (!in_array($key, $keys, true) || !is_string($value) || mb_strlen($value) > 500) {
                api_fail(422, 'One or more settings are invalid.');
            }
            $stmt->execute([$key, trim($value)]);
            $saved[] = $key;
        }
        api_audit($user, 'content.settings', 'site_settings', null, ['keys' => $saved]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/announcements') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = is_string($body['id'] ?? null) && preg_match('/^[a-f0-9-]{36}$/', $body['id']) ? $body['id'] : null;
        $title = appthon_required_string($body, 'title', 200, 'Announcement title');
        $text = trim((string)($body['body'] ?? ''));
        if (mb_strlen($text) > 4000 || !is_bool($body['pinned'] ?? null) || !is_bool($body['published'] ?? null)) {
            api_fail(422, 'Announcement details are invalid.');
        }
        if ($id) {
            $stmt = api_db()->prepare('UPDATE appthon_announcements SET title = ?, body = ?, pinned = ?, published = ? WHERE id = ?');
            $stmt->execute([$title, $text, (int)$body['pinned'], (int)$body['published'], $id]);
            if ($stmt->rowCount() === 0) {
                $check = api_db()->prepare('SELECT id FROM appthon_announcements WHERE id = ?');
                $check->execute([$id]);
                if (!$check->fetch()) {
                    api_fail(404, 'Announcement not found.');
                }
            }
        } else {
            $id = api_uuid();
            $stmt = api_db()->prepare('INSERT INTO appthon_announcements (id, title, body, pinned, published) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$id, $title, $text, (int)$body['pinned'], (int)$body['published']]);
        }
        api_audit($user, 'announcement.save', 'announcement', $id, ['title' => $title, 'published' => $body['published']]);
        return ['ok' => true];
    }

    if (preg_match('#^/admin/announcements/([a-f0-9-]{36})$#', $path, $matches) && $method === 'DELETE') {
        api_require_csrf();
        $user = api_require_role('admin');
        $stmt = api_db()->prepare('DELETE FROM appthon_announcements WHERE id = ?');
        $stmt->execute([$matches[1]]);
        if ($stmt->rowCount() === 0) {
            api_fail(404, 'Announcement not found.');
        }
        api_audit($user, 'announcement.delete', 'announcement', $matches[1]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/email/retry') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $id = (string)($body['id'] ?? '');
        $stmt = api_db()->prepare('SELECT status, to_email FROM appthon_email_queue WHERE id = ?');
        $stmt->execute([$id]);
        $mail = $stmt->fetch();
        if (!$mail || $mail['status'] !== 'failed') {
            return ['ok' => false, 'error' => 'Only failed emails can be retried.'];
        }
        $update = api_db()->prepare('UPDATE appthon_email_queue SET status = ?, error_details = NULL, sent_at = NULL WHERE id = ?');
        $update->execute(['queued', $id]);
        api_audit($user, 'email.retry', 'email', $id, ['to' => $mail['to_email']]);
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/admin/email/process') {
        api_require_csrf();
        $user = api_require_role('admin');
        $result = email_worker_process_queue(20);
        api_audit($user, 'email.process', 'email', null, ['result' => $result]);
        if (!$result['ok']) {
            return $result;
        }
        return $result;
    }

    return null;
}
