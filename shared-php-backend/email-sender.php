<?php

declare(strict_types=1);

function email_delivery_configuration_error(array $mailConfig): ?string
{
    if (empty($mailConfig['enabled'])) {
        return 'Email delivery is disabled. Configure the mail provider and enable delivery after reviewing the queue.';
    }

    $provider = strtolower(trim((string)($mailConfig['provider'] ?? 'resend')));
    if (!in_array($provider, ['gmail', 'resend'], true)) {
        return 'Configure MAIL_PROVIDER as gmail or resend.';
    }

    $sender = trim((string)($mailConfig['from'] ?? ''));
    $replyTo = trim((string)($mailConfig['reply_to'] ?? ''));
    if (!filter_var($sender, FILTER_VALIDATE_EMAIL) || ($replyTo !== '' && !filter_var($replyTo, FILTER_VALIDATE_EMAIL))) {
        return 'Configure a valid MAIL_FROM address and optional MAIL_REPLY_TO address.';
    }
    if (!function_exists('curl_init')) {
        return 'Enable the PHP cURL extension before sending email.';
    }

    if ($provider === 'resend') {
        return trim((string)($mailConfig['resend_api_key'] ?? '')) === ''
            ? 'Configure RESEND_API_KEY before sending through Resend.'
            : null;
    }

    $username = trim((string)($mailConfig['smtp_username'] ?? ''));
    $password = preg_replace('/\s+/', '', (string)($mailConfig['smtp_app_password'] ?? ''));
    if (!filter_var($username, FILTER_VALIDATE_EMAIL) || $password === '') {
        return 'Configure the Gmail SMTP username and Google App Password.';
    }
    if (strcasecmp($sender, $username) !== 0) {
        return 'For Gmail SMTP, MAIL_FROM must match the authenticated Gmail account.';
    }

    return null;
}

function email_delivery_send_message(array $message, array $mailConfig): ?string
{
    $provider = strtolower(trim((string)($mailConfig['provider'] ?? 'resend')));
    return $provider === 'gmail'
        ? email_delivery_send_gmail($message, $mailConfig)
        : email_delivery_send_resend($message, $mailConfig);
}

function email_delivery_send_resend(array $message, array $mailConfig): ?string
{
    $sender = trim((string)$mailConfig['from']);
    $fromName = str_replace(["\r", "\n"], '', trim((string)($mailConfig['from_name'] ?? 'APPTHON')));
    $payload = [
        'from' => $fromName === '' ? $sender : $fromName . ' <' . $sender . '>',
        'to' => [(string)$message['to_email']],
        'subject' => str_replace(["\r", "\n"], '', (string)$message['subject']),
        'text' => (string)$message['body'],
    ];
    $replyTo = trim((string)($mailConfig['reply_to'] ?? ''));
    if ($replyTo !== '') {
        $payload['reply_to'] = $replyTo;
    }

    try {
        $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return 'Could not encode the email for Resend.';
    }

    $curl = curl_init('https://api.resend.com/emails');
    if ($curl === false) {
        return 'Could not initialize the Resend request.';
    }
    $configured = curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . trim((string)$mailConfig['resend_api_key']),
            'Content-Type: application/json',
            'Idempotency-Key: ' . (string)$message['id'],
        ],
    ]);
    if (!$configured) {
        curl_close($curl);
        return 'Could not configure the Resend request.';
    }

    $response = curl_exec($curl);
    $status = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $curlError = curl_errno($curl);
    curl_close($curl);

    if ($response === false) {
        return 'Could not reach Resend (cURL error ' . $curlError . ').';
    }
    if ($status < 200 || $status >= 300) {
        return 'Resend rejected the email (HTTP ' . $status . ').';
    }
    $result = json_decode($response, true);
    return is_array($result) && is_string($result['id'] ?? null) && $result['id'] !== ''
        ? null
        : 'Resend returned an invalid success response.';
}

function email_delivery_send_gmail(array $message, array $mailConfig): ?string
{
    $sender = trim((string)$mailConfig['from']);
    $recipient = trim((string)$message['to_email']);
    $senderName = str_replace(["\r", "\n"], '', trim((string)($mailConfig['from_name'] ?? 'APPTHON')));
    $username = trim((string)$mailConfig['smtp_username']);
    $password = preg_replace('/\s+/', '', (string)$mailConfig['smtp_app_password']);
    $replyTo = trim((string)($mailConfig['reply_to'] ?? ''));

    $encodedName = $senderName === '' ? '' : '=?UTF-8?B?' . base64_encode($senderName) . '?=';
    $encodedSubject = '=?UTF-8?B?' . base64_encode(str_replace(["\r", "\n"], '', (string)$message['subject'])) . '?=';
    $fromHeader = $encodedName === '' ? $sender : $encodedName . ' <' . $sender . '>';
    $headers = [
        'From: ' . $fromHeader,
        'To: ' . $recipient,
        'Subject: ' . $encodedSubject,
        'Date: ' . gmdate('D, d M Y H:i:s') . ' +0000',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    if ($replyTo !== '') {
        $headers[] = 'Reply-To: ' . $replyTo;
    }
    $body = str_replace(["\r\n", "\r"], "\n", (string)$message['body']);
    $smtpMessage = implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($body), 76, "\r\n");

    $stream = fopen('php://temp', 'r+');
    if ($stream === false) {
        return 'Could not prepare the email for Gmail SMTP.';
    }
    if (fwrite($stream, $smtpMessage) === false) {
        fclose($stream);
        return 'Could not prepare the email for Gmail SMTP.';
    }
    rewind($stream);

    $curl = curl_init('smtp://smtp.gmail.com:587');
    if ($curl === false) {
        fclose($stream);
        return 'Could not initialize the Gmail SMTP request.';
    }
    $configured = curl_setopt_array($curl, [
        CURLOPT_USERNAME => $username,
        CURLOPT_PASSWORD => $password,
        CURLOPT_USE_SSL => CURLUSESSL_ALL,
        CURLOPT_MAIL_FROM => '<' . $sender . '>',
        CURLOPT_MAIL_RCPT => [$recipient],
        CURLOPT_UPLOAD => true,
        CURLOPT_READDATA => $stream,
        CURLOPT_INFILESIZE => strlen($smtpMessage),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);
    if (!$configured) {
        curl_close($curl);
        fclose($stream);
        return 'Could not configure the Gmail SMTP request.';
    }

    $response = curl_exec($curl);
    $curlError = curl_errno($curl);
    $error = curl_error($curl);
    curl_close($curl);
    fclose($stream);

    if ($response === false) {
        return 'Gmail SMTP rejected or could not send the email (cURL error ' . $curlError . '): ' . $error;
    }
    return null;
}
