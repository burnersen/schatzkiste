<?php
/* Schatzkiste – JSON-Aktionen: Konten (einrichten, anmelden, verwalten) und Abgleich (eigenes Dokument, Dokument des Hauses).
   Aufruf: POST ?action=api mit JSON { do: "...", ... }. Jede Anfrage braucht die Kopfzeile X-SK (fremde Seiten können sie nicht setzen),
   angemeldet zusätzlich das Kennzeichen aus „state“ in X-SK-CSRF. */
defined('SK_VERSION') || exit;

skHeaders();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function skOut(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function skErr(string $msg, int $code = 400): void {
    skOut(['error' => $msg], $code);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !isset($_SERVER['HTTP_X_SK'])) skErr('Ungültige Anfrage.', 400);
$raw = (string)file_get_contents('php://input', false, null, 0, SK_MAX_DOC + 65536);
if (strlen($raw) > SK_MAX_DOC + 4096) skErr('Zu viele Daten für den Abgleich.', 413);
$in = json_decode($raw, true);
if (!is_array($in)) skErr('Ungültige Anfrage.', 400);
$do = isset($in['do']) && is_string($in['do']) ? $in['do'] : '';
$str = function (string $k) use ($in): string { return isset($in[$k]) && is_string($in[$k]) ? $in[$k] : ''; };

$me = skCurrentUser();

/** Was die App über das Konto wissen muss */
function skMeOut(?array $me): array {
    return ['setup' => !skHasUsers(), 'me' => $me ? ['id' => $me['id'], 'name' => $me['name'], 'admin' => $me['is_admin'], 'editor' => $me['editor'], 'csrf' => $me['csrf']] : null, 'v' => SK_VERSION,
            'upd' => (!$me || $me['is_admin']) && (!$me ? !skHasUsers() : true) && skUpdNewer(skUpdInfo()) ? skUpdInfo()['v'] : ''];
}

/** Ein Dokument lesen: [rev, data] */
function skDoc(string $id): array {
    $row = skQ('SELECT rev, data FROM docs WHERE id = ?', [$id])->fetch();
    return $row ? [(int)$row['rev'], (string)$row['data']] : [0, '{}'];
}

/** Ein Dokument schreiben, wenn der Stand des Geräts noch der des Servers ist. Liefert den neuen Zähler oder 0 bei Konflikt. */
function skDocPut(string $id, int $base, $doc): int {
    if (!is_array($doc)) skErr('Ungültige Anfrage.', 400);
    $json = json_encode($doc ?: new stdClass(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || strlen($json) > SK_MAX_DOC) skErr('Zu viele Daten für den Abgleich.', 413);
    $db = skDb();
    $db->beginTransaction();
    [$rev] = skDoc($id);
    if ($rev !== $base) { $db->rollBack(); return 0; }
    skQ('INSERT INTO docs (id, rev, data, at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET rev = excluded.rev, data = excluded.data, at = excluded.at',
        [$id, $rev + 1, $json, time()]);
    $db->commit();
    return $rev + 1;
}

if ($do === 'state') skOut(skMeOut($me));

if ($do === 'setup') {
    if (skHasUsers()) skErr('Schatzkiste ist schon eingerichtet.', 403);
    $e = skSetup($str('name'), $str('pass'), $str('pass2'));
    if ($e !== '') skErr($e);
    skOut(['ok' => true]);
}
if ($do === 'login') {
    if (!skHasUsers()) skErr('Auf diesem Server gibt es noch keine Konten.', 403);
    $e = skLogin($str('name'), $str('pass'));
    if ($e !== '') skErr($e, 401);
    skOut(['ok' => true]);
}

/* ---------- Update. Der Administrator darf alles. Solange es noch gar kein Konto gibt, darf jeder nachsehen und die neueste
   offizielle Version einspielen (das täte das automatische Update ohnehin), aber nicht zurückgehen oder die Automatik umstellen. ---------- */
if (strpos($do, 'upd') === 0) {
    $admin = $me && $me['is_admin'] && hash_equals($me['csrf'], (string)($_SERVER['HTTP_X_SK_CSRF'] ?? ''));
    if (!$admin && skHasUsers()) skErr('Das darf nur der Administrator.', 403);
    if (!$admin && !in_array($do, ['upd', 'upd_check', 'upd_install'], true)) skErr('Dafür braucht es ein Konto als Administrator.', 403);
    $err = '';
    try {
        if ($do === 'upd_auto') skConfigSet('auto_update', !empty($in['on']));
        elseif ($do === 'upd_check') skUpdCheck();
        elseif ($do === 'upd_install' || $do === 'upd_rollback') {
            $lock = @fopen(SK_DATA_DIR . '/update.lock', 'c');
            if ($lock) flock($lock, LOCK_EX);
            try {
                if ($do === 'upd_install') {
                    $info = skUpdCheck();
                    if (!skUpdNewer($info)) throw new RuntimeException('already newest');
                    skUpdInstall($info);
                    $v = $info['v'];
                } else $v = skUpdRollback();
            } finally { if ($lock) { flock($lock, LOCK_UN); fclose($lock); } }
            skOut(['ok' => true, 'v' => $v]);
        } elseif ($do !== 'upd') skErr('Unbekannte Aktion.', 400);
    } catch (RuntimeException $e) {
        if ($do === 'upd_install' || $do === 'upd_rollback') skErr(skUpdMsg($e), 500);
        $err = skUpdMsg($e);
    }
    skOut(skUpdStatus($admin, $err));
}

/* ---------- ab hier nur angemeldet ---------- */
if (!$me) skErr('Bitte anmelden.', 401);
if (!hash_equals($me['csrf'], (string)($_SERVER['HTTP_X_SK_CSRF'] ?? ''))) skErr('Die Sitzung ist abgelaufen. Bitte die Seite neu laden.', 403);

if ($do === 'logout') {
    skLogout($me);
    skOut(['ok' => true]);
}

/* Abgleich. Das Gerät schickt, welchen Stand es kennt (rev, hrev) und, wenn es Neues hat, sein Dokument (doc, hdoc).
   Passt der Stand nicht mehr, kommt das Dokument des Servers zurück, das Gerät führt zusammen und schickt noch einmal. */
if ($do === 'sync') {
    $out = ['ok' => true];
    $uid = 'u:' . $me['id'];
    $rev = (int)($in['rev'] ?? 0);
    if (array_key_exists('doc', $in)) {
        $new = skDocPut($uid, $rev, $in['doc']);
        if ($new) $out['rev'] = $rev = $new;
    }
    [$srev, $sdoc] = skDoc($uid);
    if ($srev !== $rev) { $out['rev'] = $srev; $out['doc'] = json_decode($sdoc, true) ?: new stdClass(); }
    $hrev = (int)($in['hrev'] ?? 0);
    if (array_key_exists('hdoc', $in)) {
        if (!$me['editor']) skErr('Die Inhalte des Hauses darf nur ändern, wer dafür freigeschaltet ist.', 403);
        $new = skDocPut('house', $hrev, $in['hdoc']);
        if ($new) $out['hrev'] = $hrev = $new;
    }
    [$shrev, $shdoc] = skDoc('house');
    if ($shrev !== $hrev) { $out['hrev'] = $shrev; $out['hdoc'] = json_decode($shdoc, true) ?: new stdClass(); }
    $out['editor'] = $me['editor'];
    skOut($out);
}

if ($do === 'me_pass') {
    $row = skQ('SELECT pass FROM users WHERE id = ?', [$me['id']])->fetch();
    if (!$row || !password_verify($str('old'), $row['pass'])) skErr('Das bisherige Passwort stimmt nicht.');
    if (($e = skCheckPass($str('pass'))) !== '') skErr($e);
    skQ('UPDATE users SET pass = ? WHERE id = ?', [password_hash($str('pass'), PASSWORD_DEFAULT), $me['id']]);
    skQ('DELETE FROM sessions WHERE user_id = ? AND hash <> ?', [$me['id'], $me['hash']]);   // andere Geräte abmelden
    skOut(['ok' => true]);
}

/* ---------- ab hier nur der Administrator ---------- */
if (!$me['is_admin']) skErr('Das darf nur der Administrator.', 403);

$users = function (): array {
    $out = [];
    foreach (skQ('SELECT id, name, is_admin, editor FROM users ORDER BY name COLLATE NOCASE') as $r) {
        $out[] = ['id' => (int)$r['id'], 'name' => $r['name'], 'admin' => (int)$r['is_admin'] === 1, 'editor' => (int)$r['is_admin'] === 1 || (int)$r['editor'] === 1];
    }
    return $out;
};

if ($do === 'users') skOut(['users' => $users()]);

if ($do === 'user_add') {
    $name = trim($str('name'));
    if (($e = skCheckName($name)) !== '') skErr($e);
    if (($e = skCheckPass($str('pass'))) !== '') skErr($e);
    if ((int)skQ('SELECT COUNT(*) FROM users')->fetchColumn() >= SK_MAX_USERS) skErr('Mehr Konten gehen nicht.');
    if (skQ('SELECT 1 FROM users WHERE name = ?', [$name])->fetch()) skErr('Diesen Namen gibt es schon.');
    skQ('INSERT INTO users (name, pass, is_admin, editor, created_at) VALUES (?, ?, 0, ?, ?)', [$name, password_hash($str('pass'), PASSWORD_DEFAULT), empty($in['editor']) ? 0 : 1, time()]);
    skOut(['users' => $users()]);
}

$uid = (int)($in['id'] ?? 0);
$target = $uid ? skQ('SELECT id, is_admin FROM users WHERE id = ?', [$uid])->fetch() : null;

if ($do === 'user_set') {
    if (!$target) skErr('Dieses Konto gibt es nicht mehr.', 404);
    if (array_key_exists('editor', $in)) skQ('UPDATE users SET editor = ? WHERE id = ?', [empty($in['editor']) ? 0 : 1, $uid]);
    if ($str('pass') !== '') {
        if (($e = skCheckPass($str('pass'))) !== '') skErr($e);
        skQ('UPDATE users SET pass = ? WHERE id = ?', [password_hash($str('pass'), PASSWORD_DEFAULT), $uid]);
        if ($uid !== $me['id']) skQ('DELETE FROM sessions WHERE user_id = ?', [$uid]);
    }
    skOut(['users' => $users()]);
}

if ($do === 'user_del') {
    if (!$target) skErr('Dieses Konto gibt es nicht mehr.', 404);
    if ($uid === $me['id'] || (int)$target['is_admin'] === 1) skErr('Das Konto des Administrators lässt sich nicht löschen.');
    skQ('DELETE FROM sessions WHERE user_id = ?', [$uid]);
    skQ('DELETE FROM docs WHERE id = ?', ['u:' . $uid]);
    skQ('DELETE FROM users WHERE id = ?', [$uid]);
    skOut(['users' => $users()]);
}

skErr('Unbekannte Aktion.', 404);
