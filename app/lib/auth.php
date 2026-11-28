<?php
/* Schatzkiste – Konten, Anmeldung, Sitzungen, Bremse gegen Durchprobieren */
defined('SK_VERSION') || exit;

/** Meldungen des Servers stehen auf Deutsch im Code, die App übersetzt sie selbst (der deutsche Text ist der Schlüssel) */
function skM(string $s, ...$a): string {
    return $a ? vsprintf($s, $a) : $s;
}

function skHasUsers(): bool {
    return skHasDb() && (int)skDb()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
}

/** Prüft Name und Passwort eines neuen Kontos, liefert Fehlertext oder '' */
function skCheckName(string $name): string {
    $len = function_exists('mb_strlen') ? mb_strlen($name) : strlen($name);
    if ($len < 2 || $len > 30) return skM('Der Name muss 2 bis 30 Zeichen lang sein.');
    if (preg_match('/[\x00-\x1f<>]/', $name)) return skM('Der Name enthält unzulässige Zeichen.');
    return '';
}

function skCheckPass(string $pass): string {
    if (strlen($pass) < 8) return skM('Das Passwort muss mindestens 8 Zeichen lang sein.');
    if (strlen($pass) > 200) return skM('Das Passwort ist zu lang.');
    return '';
}

/* ---------- Sitzungen: zufälliges Kennzeichen im Cookie, in der Datenbank steht nur dessen Prüfsumme ---------- */

function skCookie(string $value, int $expires): void {
    $path = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';
    setcookie(SK_COOKIE, $value, ['expires' => $expires, 'path' => $path, 'secure' => skIsHttps(), 'httponly' => true, 'samesite' => 'Lax']);
}

function skStartSession(int $userId): void {
    $token = bin2hex(random_bytes(32));
    $exp = time() + SK_SESSION_DAYS * 86400;
    skQ('INSERT INTO sessions (hash, user_id, csrf, expires, touched) VALUES (?, ?, ?, ?, ?)',
        [hash('sha256', $token), $userId, bin2hex(random_bytes(24)), $exp, time()]);
    skCookie($token, $exp);
    if (random_int(1, 20) === 1) skQ('DELETE FROM sessions WHERE expires < ?', [time()]);
}

/** Der angemeldete Benutzer oder null. Enthält id, name, is_admin, csrf, hash. */
function skCurrentUser(): ?array {
    static $done = false, $user = null;
    if ($done) return $user;
    $done = true;
    $token = $_COOKIE[SK_COOKIE] ?? '';
    if (!is_string($token) || !preg_match('/^[0-9a-f]{64}$/', $token) || !skHasDb()) return null;
    $hash = hash('sha256', $token);
    $row = skQ('SELECT s.hash, s.csrf, s.expires, s.touched, u.id, u.name, u.is_admin, u.editor FROM sessions s JOIN users u ON u.id = s.user_id
                WHERE s.hash = ? AND s.expires > ?', [$hash, time()])->fetch();
    if (!$row) return null;
    // Höchstens einmal am Tag verlängern, damit die Abfrage alle paar Sekunden nichts schreibt
    if (time() - (int)$row['touched'] > 86400) {
        $exp = time() + SK_SESSION_DAYS * 86400;
        skQ('UPDATE sessions SET expires = ?, touched = ? WHERE hash = ?', [$exp, time(), $hash]);
        skCookie($token, $exp);
    }
    $user = ['id' => (int)$row['id'], 'name' => $row['name'], 'is_admin' => (int)$row['is_admin'] === 1, 'editor' => (int)$row['is_admin'] === 1 || (int)$row['editor'] === 1, 'csrf' => $row['csrf'], 'hash' => $hash];
    return $user;
}

function skLogout(array $me): void {
    skQ('DELETE FROM sessions WHERE hash = ?', [$me['hash']]);
    skCookie('', time() - 3600);
}

/* ---------- Bremse: nach 5 Fehlversuchen wächst die Wartezeit, gemerkt wird nur eine Prüfsumme ---------- */

function skThrottleKeys(string $name): array {
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    $lower = function_exists('mb_strtolower') ? mb_strtolower($name) : strtolower($name);
    return [hash('sha256', 'ip|' . $ip), hash('sha256', 'name|' . $lower . '|' . $ip)];
}

/** Sekunden, die noch gewartet werden muss (0 = frei) */
function skThrottleWait(string $name): int {
    $wait = 0;
    foreach (skThrottleKeys($name) as $i => $k) {
        $row = skQ('SELECT fails, last FROM throttle WHERE k = ?', [$k])->fetch();
        if (!$row) continue;
        $limit = $i === 0 ? 20 : 5;   // pro Adresse großzügiger als pro Name
        $over = (int)$row['fails'] - $limit;
        if ($over < 0) continue;
        $lock = min(3600, 30 * (2 ** min($over, 7)));
        $wait = max($wait, (int)$row['last'] + $lock - time());
    }
    return max(0, $wait);
}

function skThrottleFail(string $name): void {
    foreach (skThrottleKeys($name) as $k) {
        skQ('INSERT INTO throttle (k, fails, last) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET fails = fails + 1, last = excluded.last', [$k, time()]);
    }
    skQ('DELETE FROM throttle WHERE last < ?', [time() - 86400]);
}

function skThrottleClear(string $name): void {
    skQ('DELETE FROM throttle WHERE k = ?', [skThrottleKeys($name)[1]]);
}

/* ---------- Einrichtung und Anmeldung ---------- */

/** Erstes Konto = Administrator. Liefert Fehlertext oder ''. */
function skSetup(string $name, string $pass, string $pass2): string {
    $name = trim($name);
    if (($e = skCheckName($name)) !== '') return $e;
    if (($e = skCheckPass($pass)) !== '') return $e;
    if ($pass !== $pass2) return skM('Die beiden Passwörter stimmen nicht überein.');
    $db = skDb();
    $db->beginTransaction();
    if ((int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0) { $db->rollBack(); return skM('Schatzkiste ist schon eingerichtet.'); }
    skQ('INSERT INTO users (name, pass, is_admin, editor, created_at) VALUES (?, ?, 1, 1, ?)', [$name, password_hash($pass, PASSWORD_DEFAULT), time()]);
    $uid = (int)$db->lastInsertId();
    $db->commit();
    skStartSession($uid);
    return '';
}

function skLogin(string $name, string $pass): string {
    $name = trim($name);
    if ($name === '' || $pass === '') return skM('Bitte Name und Passwort eingeben.');
    $wait = skThrottleWait($name);
    if ($wait > 0) return skM('Zu viele Fehlversuche. Bitte in %s noch einmal versuchen.', $wait > 90 ? skM('%d Minuten', (int)ceil($wait / 60)) : skM('%d Sekunden', $wait));
    $row = skQ('SELECT id, pass FROM users WHERE name = ?', [$name])->fetch();
    // Auch ohne Treffer rechnen, damit die Antwortzeit nichts verrät
    $ok = password_verify($pass, $row ? $row['pass'] : '$2y$10$abcdefghijklmnopqrstuuJ7i0kE5cH3f8QZ6y0K3d0a8mQ9oQe1e');
    if (!$row || !$ok) {
        skThrottleFail($name);
        return skM('Name oder Passwort stimmt nicht.');
    }
    skThrottleClear($name);
    if (password_needs_rehash($row['pass'], PASSWORD_DEFAULT)) {
        skQ('UPDATE users SET pass = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $row['id']]);
    }
    skStartSession((int)$row['id']);
    return '';
}
