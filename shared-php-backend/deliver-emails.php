<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'bootstrap.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'email-sender.php';

function email_worker_fail(string $message, int $exitCode = 1): never
{
    fwrite(STDERR, $message . PHP_EOL);
    exit($exitCode);
}

$options = getopt('', ['limit::', 'dry-run']);
$limit = isset($options['limit']) ? filter_var($options['limit'], FILTER_VALIDATE_INT) : 20;
$dryRun = array_key_exists('dry-run', $options);
if ($limit === false || $limit < 1 || $limit > 50) {
    email_worker_fail('The --limit must be between 1 and 50.', 2);
}

$mailConfig = api_config()['mail'] ?? [];
if (!$dryRun) {
    $configError = email_delivery_configuration_error($mailConfig);
    if ($configError !== null) {
        email_worker_fail($configError, 2);
    }
}

$db = api_db();
$lock = $db->query("SELECT GET_LOCK('sac_suite_email_worker', 0)")->fetchColumn();
if ((int)$lock !== 1) {
    email_worker_fail('Another email worker is already running.', 3);
}

$sent = 0;
$failed = 0;
$processed = 0;
try {
    if (!$dryRun) {
        $stale = $db->prepare(
            'UPDATE appthon_email_queue SET status = ?, error_details = ?, sent_at = NULL ' .
            'WHERE status = ? AND last_attempt_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 MINUTE)'
        );
        $stale->execute(['failed', 'Worker stopped before recording a delivery result; verify the recipient before retrying.', 'sending']);
    }

    $read = $db->prepare(
        'SELECT id, to_email, subject, body FROM appthon_email_queue ' .
        'WHERE status = ? ORDER BY created_at ASC LIMIT ' . (int)$limit
    );
    $read->execute(['queued']);
    $messages = $read->fetchAll();

    foreach ($messages as $message) {
        if ($dryRun) {
            $processed++;
            continue;
        }

        $claim = $db->prepare(
            'UPDATE appthon_email_queue SET status = ?, error_details = NULL, last_attempt_at = UTC_TIMESTAMP(), ' .
            'attempt_count = attempt_count + 1 WHERE id = ? AND status = ?'
        );
        $claim->execute(['sending', $message['id'], 'queued']);
        if ($claim->rowCount() !== 1) {
            continue;
        }

        $recipient = trim((string)$message['to_email']);
        $failure = null;
        if (!filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            $failure = 'The recipient address is invalid.';
        } else {
            try {
                $failure = email_delivery_send_message($message, $mailConfig);
            } catch (Throwable $error) {
                $failure = mb_substr($error->getMessage(), 0, 1000);
            }
        }

        if ($failure !== null) {
            $update = $db->prepare('UPDATE appthon_email_queue SET status = ?, error_details = ?, sent_at = NULL WHERE id = ? AND status = ?');
            $update->execute(['failed', $failure, $message['id'], 'sending']);
            error_log('[email-worker] Message ' . $message['id'] . ' failed: ' . $failure);
            $failed++;
        } else {
            $update = $db->prepare('UPDATE appthon_email_queue SET status = ?, error_details = NULL, sent_at = UTC_TIMESTAMP() WHERE id = ? AND status = ?');
            $update->execute(['sent', $message['id'], 'sending']);
            $sent++;
        }
        $processed++;
    }

    fwrite(STDOUT, json_encode([
        'ok' => true,
        'dryRun' => $dryRun,
        'processed' => $processed,
        'sent' => $sent,
        'failed' => $failed,
    ], JSON_UNESCAPED_SLASHES) . PHP_EOL);
} finally {
    $db->query("SELECT RELEASE_LOCK('sac_suite_email_worker')");
}
