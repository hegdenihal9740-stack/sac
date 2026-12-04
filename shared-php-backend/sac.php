<?php

declare(strict_types=1);

function sac_event_slug_exists(string $slug): bool
{
    $stmt = api_db()->prepare('SELECT 1 FROM sac_events WHERE slug = ? AND status = ?');
    $stmt->execute([$slug, 'published']);
    if ($stmt->fetchColumn()) {
        return true;
    }
    if (preg_match('/^submitted-([a-f0-9-]{36})$/', $slug, $matches)) {
        $stmt = api_db()->prepare(
            "SELECT 1 FROM event_listings WHERE id = ? AND (" .
            "status = ? OR (published_snapshot_json IS NOT NULL AND status IN (?, ?, ?)))"
        );
        $stmt->execute([$matches[1], 'published', 'draft', 'pending_review', 'needs_changes']);
        return (bool)$stmt->fetchColumn();
    }
    return false;
}

function sac_register_event_reference(string $slug): void
{
    $stmt = api_db()->prepare('INSERT IGNORE INTO sac_event_references (event_slug) VALUES (?)');
    $stmt->execute([$slug]);
}

function sac_listing_images(array $ids): array
{
    if (!$ids) {
        return [];
    }
    $ids = array_values(array_filter($ids, static fn($id) => is_string($id) && preg_match('/^[a-f0-9-]{36}$/', $id)));
    if (!$ids) {
        return [];
    }
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = api_db()->prepare("SELECT id FROM media_files WHERE id IN ($placeholders) ORDER BY FIELD(id, " . implode(',', array_map(static fn($id) => api_db()->quote($id), $ids)) . ')');
    $stmt->execute($ids);
    return array_map(static fn($row) => api_media_url($row['id']), $stmt->fetchAll());
}

function sac_listing_row(array $row, bool $usePublishedSnapshot = false): array
{
    $snapshot = $usePublishedSnapshot && !empty($row['published_snapshot_json'])
        ? api_decode($row['published_snapshot_json'])
        : null;
    $values = is_array($snapshot) ? ($snapshot['values'] ?? []) : api_decode($row['values_json']);
    if ($usePublishedSnapshot) {
        unset($values['contactPhone']);
    }
    $imageIds = is_array($snapshot)
        ? ($snapshot['imageMediaIds'] ?? [])
        : api_decode($row['image_media_ids_json'] ?? null);
    return [
        'id' => $row['id'],
        'values' => $values,
        'paid' => is_array($snapshot) ? (bool)($snapshot['paid'] ?? false) : (bool)$row['paid'],
        'savedAt' => gmdate('c', strtotime($row['updated_at'] . ' UTC')),
        'createdAt' => gmdate('c', strtotime($row['created_at'] . ' UTC')),
        'status' => is_array($snapshot) ? 'published' : $row['status'],
        'hasPublishedVersion' => $row['status'] === 'published' || !empty($row['published_snapshot_json']),
        'reviewNote' => $row['review_note'] ?? '',
        'verifiedOrganizer' => (bool)($row['organizer_verified'] ?? false),
        'popularity' => (int)($row['popularity'] ?? 0),
        'imageUrls' => sac_listing_images($imageIds),
    ];
}

function sac_parse_ticket_price(string $value): ?float
{
    $value = trim($value);
    if (!preg_match('/^(?:₹\s*)?[0-9][0-9,]*(?:\.[0-9]{1,2})?$/uD', $value)) {
        return null;
    }
    $normalized = str_replace([',', '₹', ' '], '', $value);
    if (!is_string($normalized) || !preg_match('/^\d+(?:\.\d{1,2})?$/D', $normalized)) {
        return null;
    }
    $price = (float)$normalized;
    return $price >= 1 && $price <= 99999999 ? $price : null;
}

function sac_ticket_price_from_values(array $values, string $type): ?float
{
    $key = $type === 'vip' ? 'vipTicketPrice' : 'generalTicketPrice';
    $value = $values[$key] ?? ($type === 'general' ? ($values['ticketPrice'] ?? '') : '');
    return is_string($value) && trim($value) !== '' ? sac_parse_ticket_price($value) : null;
}

function sac_validate_listing(array $values, bool $requireComplete, bool $paid): array
{
    $limits = [
        'eventName' => 160, 'domain' => 40, 'eventCategory' => 100, 'eventDate' => 40,
        'startTime' => 40, 'endTime' => 40, 'city' => 100, 'state' => 100,
        'venue' => 200, 'organizerName' => 160, 'contactEmail' => 255, 'contactPhone' => 20, 'description' => 4000,
        'ticketPrice' => 30, 'generalTicketPrice' => 30, 'vipTicketPrice' => 30,
        'registrationInfo' => 1000, 'registrationLink' => 500, 'locationLink' => 500,
        'mode' => 20,
    ];
    $multiSelectOptions = [
        'audiences' => ['All ages', 'Students', 'Professionals', 'Families'],
        'sports' => ['Athletics', 'Football', 'Kabaddi', 'Cricket'],
        'artsMedia' => ['Theatre', 'Music', 'Visual', 'Dance'],
        'gamingPlatforms' => ['PC', 'Mobile', 'Console'],
        'accessibility' => ['Wheelchair access', 'Sign language'],
        'availability' => ['Tickets left', 'Waitlist'],
    ];
    $out = [];
    foreach ($values as $key => $value) {
        if (!is_string($key)) {
            continue;
        }
        if (isset($multiSelectOptions[$key])) {
            if (!is_array($value) || count($value) > count($multiSelectOptions[$key])) {
                api_fail(422, 'One or more event filters are invalid.');
            }
            $selected = [];
            foreach ($value as $option) {
                if (!is_string($option) || !in_array($option, $multiSelectOptions[$key], true)) {
                    api_fail(422, 'One or more event filters are invalid.');
                }
                $selected[] = $option;
            }
            $out[$key] = array_values(array_unique($selected));
            continue;
        }
        if (!isset($limits[$key]) || !is_string($value)) {
            continue;
        }
        $value = trim($value);
        if (mb_strlen($value) > $limits[$key]) {
            api_fail(422, 'One or more event fields are too long.');
        }
        $out[$key] = $value;
    }
    if (isset($out['mode']) && !in_array($out['mode'], ['Offline', 'Online', 'Hybrid'], true)) {
        api_fail(422, 'Choose a valid event format.');
    }
    if (!empty($out['eventDate'])) {
        $date = $out['eventDate'];
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)
            || !checkdate((int)substr($date, 5, 2), (int)substr($date, 8, 2), (int)substr($date, 0, 4))) {
            api_fail(422, 'Enter a valid event date.');
        }
    }
    if ($requireComplete) {
        foreach (['eventName', 'domain', 'eventDate', 'city', 'venue', 'organizerName', 'contactEmail', 'contactPhone', 'description'] as $required) {
            if (empty($out[$required])) {
                api_fail(422, 'Complete all required event details before publishing.');
            }
        }
    }
    foreach (['generalTicketPrice', 'vipTicketPrice', 'ticketPrice'] as $field) {
        if (isset($out[$field]) && $out[$field] !== '' && sac_parse_ticket_price($out[$field]) === null) {
            api_fail(422, 'Enter a valid ticket price.');
        }
    }
    if ($paid && $requireComplete && sac_ticket_price_from_values($out, 'general') === null) {
        api_fail(422, 'Enter a General ticket price before publishing a paid event.');
    }
    if (!empty($out['contactEmail']) && !filter_var($out['contactEmail'], FILTER_VALIDATE_EMAIL)) {
        api_fail(422, 'Enter a valid organizer email address.');
    }
    if (!empty($out['contactPhone']) && !preg_match('/^[0-9+\\s-]{7,20}$/D', $out['contactPhone'])) {
        api_fail(422, 'Enter a valid contact phone number.');
    }
    if (!empty($out['registrationLink']) && !filter_var($out['registrationLink'], FILTER_VALIDATE_URL)) {
        api_fail(422, 'Enter a valid registration link.');
    }
    if (!empty($out['locationLink']) && !filter_var($out['locationLink'], FILTER_VALIDATE_URL)) {
        api_fail(422, 'Enter a valid location link.');
    }
    return $out;
}

function sac_save_event_listing(array $user, array $body): array
{
    $status = $body['status'] ?? 'draft';
    if (!in_array($status, ['draft', 'pending_review', 'published'], true)) {
        api_fail(422, 'Event listings can only be saved as a draft, pending review, or published.');
    }
    $paid = ($body['paid'] ?? null) === 'paid';
    $id = is_string($body['id'] ?? null) && preg_match('/^[a-f0-9-]{36}$/', $body['id']) ? $body['id'] : api_uuid();
    $images = $body['imageDataUrls'] ?? (isset($body['imageDataUrl']) ? [$body['imageDataUrl']] : null);
    if ($images !== null && (!is_array($images) || count($images) > 6)) {
        api_fail(422, 'Choose no more than 6 event images.');
    }

    $db = api_db();
    $lookup = $db->prepare(
        'SELECT id, status, paid, values_json, image_media_ids_json, published_snapshot_json ' .
        'FROM event_listings WHERE id = ? AND owner_user_id = ? LIMIT 1'
    );
    $lookup->execute([$id, $user['id']]);
    $existing = $lookup->fetch() ?: null;
    $values = sac_validate_listing(
        is_array($body['values'] ?? null) ? $body['values'] : [],
        in_array($status, ['pending_review', 'published'], true),
        $paid
    );
    if (
        $status === 'pending_review'
        && (!$existing || (
            !in_array($existing['status'], ['published', 'pending_review', 'needs_changes'], true)
            && empty($existing['published_snapshot_json'])
        ))
    ) {
        api_fail(409, 'Only changes to a published event can be submitted for review.');
    }
    $imageIds = $existing ? api_decode($existing['image_media_ids_json']) : [];
    $publishedSnapshot = $existing['published_snapshot_json'] ?? null;
    if ($status === 'published') {
        $publishedSnapshot = null;
    } elseif ($existing && $existing['status'] === 'published' && empty($publishedSnapshot)) {
        $publishedSnapshot = json_encode([
            'values' => api_decode($existing['values_json']),
            'paid' => (bool)$existing['paid'],
            'imageMediaIds' => $imageIds,
        ], JSON_UNESCAPED_SLASHES);
    }
    if ($images !== null) {
        $imageIds = [];
        foreach ($images as $image) {
            if (!is_string($image)) {
                api_fail(422, 'An event image is invalid.');
            }
            if (preg_match('#^/api/v1/(?:appthon/)?media/([a-f0-9-]{36})$#', $image, $match)) {
                $media = $db->prepare('SELECT id FROM media_files WHERE id = ? AND purpose = ? AND is_public = 1');
                $media->execute([$match[1], 'sac-event']);
                $existingMedia = $media->fetchColumn();
                if (!$existingMedia) {
                    api_fail(422, 'An event image is no longer available. Upload it again.');
                }
                $imageIds[] = $existingMedia;
            } else {
                $stored = api_store_image_data_url($image, 'sac-event', $user['id'], true);
                $imageIds[] = $stored['id'];
            }
        }
    }
    $db->beginTransaction();
    try {
        if (!$existing) {
            $role = $db->prepare('INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, ?)');
            $role->execute([$user['id'], 'organizer']);
            $stmt = $db->prepare(
                'INSERT INTO event_listings (id, owner_user_id, status, paid, values_json, image_media_ids_json) VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$id, $user['id'], $status, $paid ? 1 : 0, json_encode($values, JSON_UNESCAPED_SLASHES), json_encode($imageIds)]);
        } else {
            $stmt = $db->prepare(
                "UPDATE event_listings SET status = ?, paid = ?, values_json = ?, image_media_ids_json = ?, " .
                "published_snapshot_json = ?, review_note = '' " .
                "WHERE id = ? AND owner_user_id = ?"
            );
            $stmt->execute([
                $status,
                $paid ? 1 : 0,
                json_encode($values, JSON_UNESCAPED_SLASHES),
                json_encode($imageIds),
                $publishedSnapshot,
                $id,
                $user['id'],
            ]);
        }
        if ($status === 'published') {
            sac_register_event_reference('submitted-' . $id);
        }
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
    $read = $db->prepare('SELECT * FROM event_listings WHERE id = ?');
    $read->execute([$id]);
    return sac_listing_row($read->fetch());
}

function sac_dispatch(string $method, string $path): array|null
{
    if ($method === 'GET' && $path === '/admin/events') {
        api_require_role('admin');
        $stmt = api_db()->prepare(
            "SELECT l.*, u.name AS owner_name, u.email AS owner_email, " .
            "EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id = l.owner_user_id AND r.role = 'verified_organizer') AS organizer_verified " .
            'FROM event_listings l JOIN users u ON u.id = l.owner_user_id ' .
            'WHERE l.status IN (?, ?, ?, ?) ORDER BY FIELD(l.status, ?, ?, ?, ?), l.updated_at DESC LIMIT 500'
        );
        $statuses = ['pending_review', 'needs_changes', 'published', 'cancelled'];
        $stmt->execute([...$statuses, ...$statuses]);
        return ['items' => array_map(static function ($row) {
            return sac_listing_row($row) + [
                'ownerName' => $row['owner_name'],
                'ownerEmail' => $row['owner_email'],
            ];
        }, $stmt->fetchAll())];
    }

    if (preg_match('#^/admin/events/([a-f0-9-]{36})/organizer-verification$#', $path, $matches) && $method === 'POST') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        if (!is_bool($body['verified'] ?? null)) {
            api_fail(422, 'Choose whether the organizer should be verified.');
        }
        $db = api_db();
        $find = $db->prepare('SELECT owner_user_id, values_json FROM event_listings WHERE id = ?');
        $find->execute([$matches[1]]);
        $listing = $find->fetch();
        if (!$listing) {
            api_fail(404, 'Event listing not found.');
        }
        if ($body['verified']) {
            $role = $db->prepare('INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, ?)');
            $role->execute([$listing['owner_user_id'], 'verified_organizer']);
        } else {
            $role = $db->prepare('DELETE FROM user_roles WHERE user_id = ? AND role = ?');
            $role->execute([$listing['owner_user_id'], 'verified_organizer']);
        }
        $values = api_decode($listing['values_json']);
        api_audit($user, $body['verified'] ? 'sac.organizer.verified' : 'sac.organizer.verification_revoked', 'user', $listing['owner_user_id'], [
            'eventListingId' => $matches[1],
            'eventName' => $values['eventName'] ?? 'Untitled event',
        ]);
        return ['ok' => true, 'verifiedOrganizer' => $body['verified']];
    }

    if (preg_match('#^/admin/events/([a-f0-9-]{36})/status$#', $path, $matches) && $method === 'POST') {
        api_require_csrf();
        $user = api_require_role('admin');
        $body = api_read_json();
        $status = $body['status'] ?? '';
        if (!in_array($status, ['published', 'needs_changes', 'cancelled'], true)) {
            api_fail(422, 'Choose a valid moderation status.');
        }
        $reviewNote = trim((string)($body['reviewNote'] ?? ''));
        if (mb_strlen($reviewNote) > 1000 || ($status === 'needs_changes' && $reviewNote === '')) {
            api_fail(422, 'Add a review note of no more than 1000 characters when requesting changes.');
        }
        $db = api_db();
        $find = $db->prepare('SELECT status, values_json FROM event_listings WHERE id = ?');
        $find->execute([$matches[1]]);
        $listing = $find->fetch();
        if (!$listing) {
            api_fail(404, 'Event listing not found.');
        }
        if ($listing['status'] === 'draft') {
            api_fail(409, 'Draft event listings cannot be moderated.');
        }
        if ($status === 'published' && !in_array($listing['status'], ['pending_review', 'needs_changes'], true)) {
            api_fail(409, 'Only events awaiting review or changes can be published.');
        }
        if (in_array($status, ['published', 'cancelled'], true)) {
            $update = $db->prepare(
                'UPDATE event_listings SET status = ?, review_note = ?, published_snapshot_json = NULL WHERE id = ?'
            );
        } else {
            $update = $db->prepare('UPDATE event_listings SET status = ?, review_note = ? WHERE id = ?');
        }
        $db->beginTransaction();
        try {
            $update->execute([$status, $status === 'needs_changes' ? $reviewNote : '', $matches[1]]);
            if ($status === 'published') {
                sac_register_event_reference('submitted-' . $matches[1]);
            }
            $values = api_decode($listing['values_json']);
            api_audit($user, 'sac.event.' . $status, 'event_listing', $matches[1], [
                'eventName' => $values['eventName'] ?? 'Untitled event',
                'from' => $listing['status'],
                'to' => $status,
                'reviewNote' => $status === 'needs_changes' ? $reviewNote : '',
            ]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
        return ['ok' => true, 'status' => $status];
    }

    if ($method === 'GET' && $path === '/events') {
        $stmt = api_db()->prepare(
            "SELECT l.*, " .
            "EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id = l.owner_user_id AND r.role = 'verified_organizer') AS organizer_verified, " .
            "(SELECT COUNT(*) FROM sac_saved_events s WHERE s.event_slug = CONCAT('submitted-', l.id)) AS popularity " .
            'FROM event_listings l WHERE l.status = ? OR (l.published_snapshot_json IS NOT NULL AND l.status IN (?, ?, ?)) ' .
            'ORDER BY l.updated_at DESC LIMIT 200'
        );
        $stmt->execute(['published', 'draft', 'pending_review', 'needs_changes']);
        return ['items' => array_map(static fn($row) => sac_listing_row($row, true), $stmt->fetchAll())];
    }

    if (preg_match('#^/events/([a-z0-9-]{1,120})/likes$#', $path, $matches)) {
        $eventSlug = $matches[1];
        if (!sac_event_slug_exists($eventSlug)) {
            api_fail(404, 'Event not found.');
        }
        if ($method === 'GET') {
            $db = api_db();
            $count = $db->prepare('SELECT COUNT(*) FROM sac_event_likes WHERE event_slug = ?');
            $count->execute([$eventSlug]);
            $likeCount = (int)$count->fetchColumn();
            $user = api_current_user();
            $liked = false;
            if ($user) {
                $like = $db->prepare('SELECT 1 FROM sac_event_likes WHERE user_id = ? AND event_slug = ?');
                $like->execute([$user['id'], $eventSlug]);
                $liked = (bool)$like->fetchColumn();
            }
            return ['count' => $likeCount, 'liked' => $liked];
        }
        if ($method === 'PUT' || $method === 'DELETE') {
            api_require_csrf();
            $user = api_require_user();
            $db = api_db();
            if ($method === 'PUT') {
                $like = $db->prepare('INSERT IGNORE INTO sac_event_likes (user_id, event_slug) VALUES (?, ?)');
                $like->execute([$user['id'], $eventSlug]);
            } else {
                $like = $db->prepare('DELETE FROM sac_event_likes WHERE user_id = ? AND event_slug = ?');
                $like->execute([$user['id'], $eventSlug]);
            }
            $count = $db->prepare('SELECT COUNT(*) FROM sac_event_likes WHERE event_slug = ?');
            $count->execute([$eventSlug]);
            return ['count' => (int)$count->fetchColumn(), 'liked' => $method === 'PUT'];
        }
    }

    if ($method === 'GET' && $path === '/events/mine') {
        $user = api_require_user();
        $stmt = api_db()->prepare('SELECT * FROM event_listings WHERE owner_user_id = ? ORDER BY updated_at DESC LIMIT 200');
        $stmt->execute([$user['id']]);
        return ['items' => array_map('sac_listing_row', $stmt->fetchAll())];
    }

    if ($method === 'GET' && $path === '/events/analytics') {
        $user = api_require_user();
        $stmt = api_db()->prepare(
            "SELECT l.id, l.status, l.values_json, " .
            "COUNT(CASE WHEN b.status <> 'cancelled' THEN b.id END) AS registrations, " .
            "COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN b.quantity ELSE 0 END), 0) AS tickets, " .
            "COUNT(CASE WHEN b.status = 'pending' THEN b.id END) AS pending, " .
            "COUNT(CASE WHEN b.status = 'confirmed' THEN b.id END) AS confirmed, " .
            "COUNT(CASE WHEN b.status = 'cancelled' THEN b.id END) AS cancelled " .
            "FROM event_listings l " .
            "LEFT JOIN sac_bookings b ON b.event_slug = CONCAT('submitted-', l.id) " .
            "WHERE l.owner_user_id = ? " .
            "GROUP BY l.id, l.status, l.values_json " .
            "ORDER BY l.updated_at DESC LIMIT 200"
        );
        $stmt->execute([$user['id']]);
        return ['items' => array_map(static function ($row) {
            $values = api_decode($row['values_json']);
            return [
                'id' => $row['id'],
                'eventName' => $values['eventName'] ?? 'Untitled event',
                'status' => $row['status'],
                'registrations' => (int)$row['registrations'],
                'tickets' => (int)$row['tickets'],
                'pending' => (int)$row['pending'],
                'confirmed' => (int)$row['confirmed'],
                'cancelled' => (int)$row['cancelled'],
            ];
        }, $stmt->fetchAll())];
    }

    if ($method === 'POST' && $path === '/events') {
        api_require_csrf();
        return ['item' => sac_save_event_listing(api_require_user(), api_read_json(3_500_000))];
    }

    if (preg_match('#^/events/([a-f0-9-]{36})$#', $path, $matches) && $method === 'DELETE') {
        api_require_csrf();
        $user = api_require_user();
        $db = api_db();
        $db->beginTransaction();
        try {
            $find = $db->prepare('SELECT id FROM event_listings WHERE id = ? AND owner_user_id = ? FOR UPDATE');
            $find->execute([$matches[1], $user['id']]);
            if (!$find->fetch()) {
                api_fail(404, 'Event listing not found.');
            }

            $bookings = $db->prepare('SELECT COUNT(*) FROM sac_bookings WHERE event_slug = ?');
            $bookings->execute(['submitted-' . $matches[1]]);
            if ((int)$bookings->fetchColumn() > 0) {
                api_fail(409, 'This event has booking history and cannot be deleted. Cancel it instead to preserve its records.');
            }

            $saved = $db->prepare('DELETE FROM sac_saved_events WHERE event_slug = ?');
            $saved->execute(['submitted-' . $matches[1]]);
            $likes = $db->prepare('DELETE FROM sac_event_likes WHERE event_slug = ?');
            $likes->execute(['submitted-' . $matches[1]]);
            $reference = $db->prepare('DELETE FROM sac_event_references WHERE event_slug = ?');
            $reference->execute(['submitted-' . $matches[1]]);
            $delete = $db->prepare('DELETE FROM event_listings WHERE id = ? AND owner_user_id = ?');
            $delete->execute([$matches[1], $user['id']]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            throw $error;
        }
        return ['ok' => true];
    }

    if (preg_match('#^/events/([a-f0-9-]{36})/status$#', $path, $matches) && $method === 'POST') {
        api_require_csrf();
        $user = api_require_user();
        $body = api_read_json();
        $status = $body['status'] ?? '';
        if ($status !== 'cancelled') {
            api_fail(422, 'This status change is not allowed.');
        }
        $stmt = api_db()->prepare('UPDATE event_listings SET status = ? WHERE id = ? AND owner_user_id = ?');
        $stmt->execute(['cancelled', $matches[1], $user['id']]);
        if ($stmt->rowCount() === 0) {
            api_fail(404, 'Event listing not found.');
        }
        return ['ok' => true];
    }

    if ($method === 'POST' && $path === '/events/duplicate') {
        api_require_csrf();
        $user = api_require_user();
        $body = api_read_json();
        $sourceId = is_string($body['id'] ?? null) ? $body['id'] : '';
        $stmt = api_db()->prepare('SELECT * FROM event_listings WHERE id = ? AND owner_user_id = ?');
        $stmt->execute([$sourceId, $user['id']]);
        $source = $stmt->fetch();
        if (!$source) {
            api_fail(404, 'Event listing not found.');
        }
        $id = api_uuid();
        $insert = api_db()->prepare('INSERT INTO event_listings (id, owner_user_id, status, paid, values_json, image_media_ids_json) VALUES (?, ?, ?, ?, ?, ?)');
        $insert->execute([$id, $user['id'], 'draft', $source['paid'], $source['values_json'], $source['image_media_ids_json']]);
        $read = api_db()->prepare('SELECT * FROM event_listings WHERE id = ?');
        $read->execute([$id]);
        return ['item' => sac_listing_row($read->fetch())];
    }

    if ($method === 'GET' && $path === '/saved') {
        $user = api_require_user();
        $stmt = api_db()->prepare('SELECT event_slug FROM sac_saved_events WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$user['id']]);
        return ['items' => array_column($stmt->fetchAll(), 'event_slug')];
    }

    if (preg_match('#^/saved/([a-z0-9-]{1,120})$#', $path, $matches)) {
        api_require_csrf();
        $user = api_require_user();
        if ($method === 'PUT') {
            if (!sac_event_slug_exists($matches[1]) && !isset($_SESSION['legacy_sac_import'])) {
                api_fail(404, 'Event not found.');
            }
            $stmt = api_db()->prepare('INSERT IGNORE INTO sac_saved_events (user_id, event_slug) VALUES (?, ?)');
            $stmt->execute([$user['id'], $matches[1]]);
            return ['ok' => true];
        }
        if ($method === 'DELETE') {
            $stmt = api_db()->prepare('DELETE FROM sac_saved_events WHERE user_id = ? AND event_slug = ?');
            $stmt->execute([$user['id'], $matches[1]]);
            return ['ok' => true];
        }
    }

    if ($method === 'GET' && $path === '/follows') {
        $user = api_require_user();
        $stmt = api_db()->prepare('SELECT target_handle FROM sac_follows WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$user['id']]);
        return ['items' => array_column($stmt->fetchAll(), 'target_handle')];
    }

    if (preg_match('#^/follows/([a-zA-Z0-9._-]{1,120})$#', $path, $matches)) {
        api_require_csrf();
        $user = api_require_user();
        if ($matches[1] === 'you') {
            api_fail(422, 'You cannot follow your own profile.');
        }
        if ($method === 'PUT') {
            $stmt = api_db()->prepare('INSERT IGNORE INTO sac_follows (user_id, target_handle) VALUES (?, ?)');
            $stmt->execute([$user['id'], strtolower($matches[1])]);
            return ['ok' => true];
        }
        if ($method === 'DELETE') {
            $stmt = api_db()->prepare('DELETE FROM sac_follows WHERE user_id = ? AND target_handle = ?');
            $stmt->execute([$user['id'], strtolower($matches[1])]);
            return ['ok' => true];
        }
    }

    if ($method === 'GET' && $path === '/profile') {
        $user = api_require_user();
        $stmt = api_db()->prepare('SELECT username, profile_json FROM community_profiles WHERE user_id = ?');
        $stmt->execute([$user['id']]);
        $row = $stmt->fetch();
        if (!$row) {
            return ['profile' => null];
        }
        $profile = api_decode($row['profile_json']);
        $profile['username'] = $row['username'];
        return ['profile' => $profile];
    }

    if ($method === 'GET' && $path === '/profiles') {
        $stmt = api_db()->query('SELECT username, profile_json FROM community_profiles ORDER BY username LIMIT 200');
        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $profile = api_decode($row['profile_json']);
            $profile['username'] = $row['username'];
            $items[] = $profile;
        }
        return ['items' => $items];
    }

    if ($method === 'PUT' && $path === '/profile') {
        api_require_csrf();
        $user = api_require_user();
        $body = api_read_json(1_000_000);
        $name = trim((string)($body['name'] ?? ''));
        $type = (string)($body['type'] ?? '');
        $domain = trim((string)($body['domain'] ?? ''));
        if ($name === '' || mb_strlen($name) > 80 || $domain === '' || mb_strlen($domain) > 40 ||
            !in_array($type, ['Athlete', 'Artist / Performer', 'Gamer', 'Club / Team', 'College', 'Organizer', 'Other'], true)) {
            api_fail(422, 'Name, profile type, and domain are required.');
        }
        $photo = $body['photo'] ?? null;
        $photoId = null;
        if (is_string($photo) && str_starts_with($photo, 'data:image/')) {
            $stored = api_store_image_data_url($photo, 'community-profile', $user['id'], true, 600_000);
            $photoId = $stored['id'];
            $body['photo'] = $stored['url'];
        } elseif ($photo !== null && !is_string($photo)) {
            api_fail(422, 'The profile photo is invalid.');
        }
        $body['name'] = $name;
        $body['city'] = mb_substr(trim((string)($body['city'] ?? '')), 0, 60);
        $body['about'] = mb_substr(trim((string)($body['about'] ?? '')), 0, 1000);
        $body['extra'] = is_array($body['extra'] ?? null) ? $body['extra'] : [];
        $body['achievements'] = is_array($body['achievements'] ?? null) ? array_slice($body['achievements'], 0, 30) : [];
        $body['eventSlugs'] = is_array($body['eventSlugs'] ?? null) ? array_slice($body['eventSlugs'], 0, 50) : [];
        $accountName = api_db()->prepare('SELECT username FROM account_profiles WHERE user_id = ?');
        $accountName->execute([$user['id']]);
        $profileUsername = strtolower((string)($body['username'] ?? $accountName->fetchColumn() ?: 'member'));
        if (!preg_match('/^[a-z0-9._-]{1,40}$/', $profileUsername)) {
            api_fail(422, 'Choose a valid profile username.');
        }
        $stmt = api_db()->prepare(
            'INSERT INTO community_profiles (user_id, username, profile_json, photo_media_id) VALUES (?, ?, ?, ?) ' .
            'ON DUPLICATE KEY UPDATE username = VALUES(username), profile_json = VALUES(profile_json), photo_media_id = VALUES(photo_media_id)'
        );
        try {
            $stmt->execute([$user['id'], $profileUsername, json_encode($body, JSON_UNESCAPED_SLASHES), $photoId]);
        } catch (PDOException $error) {
            if ((string)$error->getCode() === '23000') {
                api_fail(409, 'That community profile username is already taken.');
            }
            throw $error;
        }
        $body['username'] = $profileUsername;
        return ['profile' => $body];
    }

    if (preg_match('#^/profile/([a-z0-9._-]{1,40})$#i', $path, $matches) && $method === 'GET') {
        $stmt = api_db()->prepare('SELECT profile_json FROM community_profiles WHERE username = ?');
        $stmt->execute([strtolower($matches[1])]);
        $row = $stmt->fetch();
        return ['profile' => $row ? api_decode($row['profile_json']) : null];
    }

    if ($method === 'GET' && $path === '/account-profile') {
        $user = api_require_user();
        $stmt = api_db()->prepare('SELECT username, bio, location, photo_media_id FROM account_profiles WHERE user_id = ?');
        $stmt->execute([$user['id']]);
        $profile = $stmt->fetch() ?: ['username' => '', 'bio' => '', 'location' => '', 'photo_media_id' => null];
        return ['profile' => [
            'username' => $profile['username'],
            'fullName' => $user['name'],
            'bio' => $profile['bio'],
            'location' => $profile['location'],
            'photo' => $profile['photo_media_id'] ? api_media_url($profile['photo_media_id']) : null,
        ]];
    }

    if ($method === 'PUT' && $path === '/account-profile') {
        api_require_csrf();
        $user = api_require_user();
        $body = api_read_json();
        $name = trim((string)($body['fullName'] ?? $user['name']));
        $username = strtolower(trim((string)($body['username'] ?? '')));
        if ($name === '' || mb_strlen($name) > 120 || !preg_match('/^[a-z0-9._-]{1,40}$/', $username)) {
            api_fail(422, 'Enter a display name and valid username.');
        }
        $profileRead = api_db()->prepare('SELECT photo_media_id FROM account_profiles WHERE user_id = ?');
        $profileRead->execute([$user['id']]);
        $photoId = $profileRead->fetchColumn() ?: null;
        if (array_key_exists('photo', $body)) {
            $photo = $body['photo'];
            $photoId = null;
            if (is_string($photo) && str_starts_with($photo, 'data:image/')) {
                $photoId = api_store_image_data_url($photo, 'account-profile', $user['id'], false, 600_000)['id'];
            } elseif (is_string($photo) && preg_match('#^/api/v1/(?:appthon/)?media/([a-f0-9-]{36})$#', $photo, $match)) {
                $mediaRead = api_db()->prepare('SELECT id FROM media_files WHERE id = ? AND owner_user_id = ? AND purpose = ?');
                $mediaRead->execute([$match[1], $user['id'], 'account-profile']);
                $photoId = $mediaRead->fetchColumn() ?: null;
                if ($photoId === null) {
                    api_fail(422, 'The selected profile photo is invalid.');
                }
            } elseif ($photo !== null) {
                api_fail(422, 'The selected profile photo is invalid.');
            }
        }
        $stmt = api_db()->prepare('UPDATE users SET name = ? WHERE id = ?');
        $stmt->execute([$name, $user['id']]);
        $upsert = api_db()->prepare(
            'INSERT INTO account_profiles (user_id, username, bio, location, photo_media_id) VALUES (?, ?, ?, ?, ?) ' .
            'ON DUPLICATE KEY UPDATE username = VALUES(username), bio = VALUES(bio), location = VALUES(location), photo_media_id = VALUES(photo_media_id)'
        );
        try {
            $upsert->execute([$user['id'], $username, mb_substr(trim((string)($body['bio'] ?? '')), 0, 500), mb_substr(trim((string)($body['location'] ?? '')), 0, 100), $photoId]);
        } catch (PDOException $error) {
            if ((string)$error->getCode() === '23000') {
                api_fail(409, 'That username is already in use.');
            }
            throw $error;
        }
        return [
            'user' => ['id' => $user['id'], 'name' => $name, 'email' => $user['email']],
            'profile' => [
                'username' => $username,
                'fullName' => $name,
                'bio' => mb_substr(trim((string)($body['bio'] ?? '')), 0, 500),
                'location' => mb_substr(trim((string)($body['location'] ?? '')), 0, 100),
                'photo' => $photoId ? api_media_url($photoId) : null,
            ],
        ];
    }

    if ($method === 'GET' && $path === '/bookings') {
        $user = api_require_user();
        $stmt = api_db()->prepare(
            'SELECT b.id, b.booking_code, b.event_slug, b.ticket_type, b.quantity, b.unit_price, b.total_price, b.status, b.created_at, ' .
            'COALESCE(e.name, l.values_json) AS event_name FROM sac_bookings b ' .
            'LEFT JOIN sac_events e ON e.slug = b.event_slug ' .
            'LEFT JOIN event_listings l ON CONCAT("submitted-", l.id) = b.event_slug ' .
            'WHERE b.user_id = ? ORDER BY b.created_at DESC'
        );
        $stmt->execute([$user['id']]);
        return ['items' => $stmt->fetchAll()];
    }

    if ($method === 'POST' && $path === '/bookings') {
        api_require_csrf();
        $user = api_require_user();
        $body = api_read_json();
        $slug = is_string($body['eventSlug'] ?? null) ? $body['eventSlug'] : '';
        $ticketType = $body['ticketType'] ?? 'general';
        $quantity = filter_var($body['quantity'] ?? 1, FILTER_VALIDATE_INT);
        if (!preg_match('/^[a-z0-9-]{1,120}$/', $slug) || !in_array($ticketType, ['general', 'vip'], true) || $quantity === false || $quantity < 1 || $quantity > 10) {
            api_fail(422, 'Choose a valid event and quantity.');
        }
        $db = api_db();
        $stmt = $db->prepare('SELECT price FROM sac_events WHERE slug = ? AND status = ?');
        $stmt->execute([$slug, 'published']);
        $price = $stmt->fetchColumn();
        if ($price === false && preg_match('/^submitted-([a-f0-9-]{36})$/', $slug, $match)) {
            $db->beginTransaction();
            try {
                $listing = $db->prepare(
                    "SELECT values_json, paid, published_snapshot_json FROM event_listings WHERE id = ? AND (" .
                    "status = ? OR (published_snapshot_json IS NOT NULL AND status IN (?, ?, ?))) FOR UPDATE"
                );
                $listing->execute([$match[1], 'published', 'draft', 'pending_review', 'needs_changes']);
                $row = $listing->fetch();
                if (!$row) {
                    api_fail(404, 'This event is not available for booking.');
                }
                $snapshot = !empty($row['published_snapshot_json']) ? api_decode($row['published_snapshot_json']) : null;
                $fields = is_array($snapshot) ? ($snapshot['values'] ?? []) : api_decode($row['values_json']);
                $isPaid = is_array($snapshot) ? (bool)($snapshot['paid'] ?? false) : (bool)$row['paid'];
                if (!$isPaid && $ticketType !== 'general') {
                    api_fail(422, 'VIP tickets are not available for this event.');
                }
                $price = $isPaid ? sac_ticket_price_from_values($fields, $ticketType) : 0;
                if ($price === null) {
                    api_fail(422, 'This ticket type is not available for this event.');
                }
                $unitPrice = (float)$price;
                $totalPrice = $unitPrice * $quantity;
                if ($totalPrice > 99999999.99) {
                    api_fail(422, 'The total ticket amount exceeds the supported limit.');
                }
                $id = api_uuid();
                $code = 'SAC-' . strtoupper(bin2hex(random_bytes(4)));
                $insert = $db->prepare('INSERT INTO sac_bookings (id, booking_code, user_id, event_slug, ticket_type, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
                $insert->execute([$id, $code, $user['id'], $slug, $ticketType, $quantity, $unitPrice, $totalPrice]);
                $db->commit();
                return ['booking' => ['id' => $id, 'code' => $code, 'eventSlug' => $slug, 'ticketType' => $ticketType, 'quantity' => $quantity, 'unitPrice' => $unitPrice, 'totalPrice' => $totalPrice, 'status' => 'pending']];
            } catch (Throwable $error) {
                if ($db->inTransaction()) {
                    $db->rollBack();
                }
                throw $error;
            }
        }
        if ($price === false) {
            api_fail(404, 'This event is not available for booking.');
        }
        if ($ticketType !== 'general') {
            api_fail(422, 'VIP tickets are not available for this event.');
        }
        $unitPrice = (float)$price;
        $totalPrice = $unitPrice * $quantity;
        if ($totalPrice > 99999999.99) {
            api_fail(422, 'The total ticket amount exceeds the supported limit.');
        }
        $id = api_uuid();
        $code = 'SAC-' . strtoupper(bin2hex(random_bytes(4)));
        $insert = $db->prepare('INSERT INTO sac_bookings (id, booking_code, user_id, event_slug, ticket_type, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $insert->execute([$id, $code, $user['id'], $slug, $ticketType, $quantity, $unitPrice, $totalPrice]);
        return ['booking' => ['id' => $id, 'code' => $code, 'eventSlug' => $slug, 'ticketType' => $ticketType, 'quantity' => $quantity, 'unitPrice' => $unitPrice, 'totalPrice' => $totalPrice, 'status' => 'pending']];
    }

    if (preg_match('#^/bookings/([a-f0-9-]{36})/cancel$#', $path, $matches) && $method === 'POST') {
        api_require_csrf();
        $user = api_require_user();
        $stmt = api_db()->prepare('UPDATE sac_bookings SET status = ? WHERE id = ? AND user_id = ? AND status = ?');
        $stmt->execute(['cancelled', $matches[1], $user['id'], 'pending']);
        if ($stmt->rowCount() === 0) {
            api_fail(404, 'Booking not found or can no longer be cancelled.');
        }
        return ['ok' => true];
    }

    return null;
}
