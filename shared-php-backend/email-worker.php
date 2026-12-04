<?php

declare(strict_types=1);

require_once __DIR__ . DIRECTORY_SEPARATOR . 'email-sender.php';

function email_worker_process_queue(int $limit = 20): array
{
    $mailConfig = api_config()['mail'] ?? [];
    $configError = email_delivery_configuration_error($mailConfig);
    if ($configError !== null) {
        return ['ok' => false, 'error' => $configError];
    }

    $db = api_db();
    $lock = $db->query("SELECT GET_LOCK('sac_suite_email_worker', 0)")->fetchColumn();
    if ((int)$lock !== 1) {
        return ['ok' => false, 'error' => 'Another email worker is already running.'];
    }

    $sent = 0;
    $failed = 0;
    $processed = 0;
    try {
        $stale = $db->prepare(
            'UPDATE appthon_email_queue SET status = ?, error_details = ?, sent_at = NULL ' .
            'WHERE status = ? AND last_attempt_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 MINUTE)'
        );
        $stale->execute(['failed', 'Worker stopped before recording a delivery result.', 'sending']);

        $read = $db->prepare(
            'SELECT id, to_email, subject, body FROM appthon_email_queue ' .
            'WHERE status = ? ORDER BY created_at ASC LIMIT ' . max(1, min(50, $limit))
        );
        $read->execute(['queued']);
        foreach ($read->fetchAll() as $message) {
            $claim = $db->prepare(
                'UPDATE appthon_email_queue SET status = ?, error_details = NULL, last_attempt_at = UTC_TIMESTAMP(), ' .
                'attempt_count = attempt_count + 1 WHERE id = ? AND status = ?'
            );
            $claim->execute(['sending', $message['id'], 'queued']);
            if ($claim->rowCount() !== 1) continue;

            $recipient = trim((string)$message['to_email']);
            $failure = !filter_var($recipient, FILTER_VALIDATE_EMAIL)
                ? 'The recipient address is invalid.'
                : email_delivery_send_message($message, $mailConfig);
            if ($failure !== null) {
                $update = $db->prepare('UPDATE appthon_email_queue SET status = ?, error_details = ?, sent_at = NULL WHERE id = ? AND status = ?');
                $update->execute(['failed', $failure, $message['id'], 'sending']);
                $failed++;
            } else {
                $update = $db->prepare('UPDATE appthon_email_queue SET status = ?, error_details = NULL, sent_at = UTC_TIMESTAMP() WHERE id = ? AND status = ?');
                $update->execute(['sent', $message['id'], 'sending']);
                $sent++;
            }
            $processed++;
        }
        return ['ok' => true, 'processed' => $processed, 'sent' => $sent, 'failed' => $failed];
    } finally {
        $db->query("SELECT RELEASE_LOCK('sac_suite_email_worker')");
    }
}
