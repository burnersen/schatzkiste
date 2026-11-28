<?php
/* Schatzkiste – Datenbank (SQLite) für Konten, Sitzungen und die Daten zum Abgleich. Wird erst angelegt, wenn jemand ein Konto einrichtet. */
defined('SK_VERSION') || exit;

define('SK_SCHEMA', 1);

function skFatal(string $msg): void {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    exit(json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE));
}

/** Name der Datenbank-Datei: zufällig und in einer .php-Datei gemerkt, damit sie von außen niemand findet, falls die .htaccess einmal nicht greift */
function skDbFile(bool $create): string {
    $cfg = skConfig();   // legt data/ samt Sperre an
    $file = SK_DATA_DIR . '/db.php';
    if (is_file($file)) {
        $name = @include $file;
        if (is_string($name) && preg_match('~^sk_[0-9a-f]{24}\.sqlite$~', $name)) return SK_DATA_DIR . '/' . $name;
    }
    if (!$create) return '';
    if (empty($cfg['writable'])) skFatal('In den Ordner data/ kann nicht geschrieben werden. Bitte die Schreibrechte prüfen.');
    $name = 'sk_' . bin2hex(random_bytes(12)) . '.sqlite';
    if (@file_put_contents($file, "<?php\n// Schatzkiste: automatisch angelegt. Nicht löschen, nicht weitergeben.\nreturn " . var_export($name, true) . ";\n", LOCK_EX) === false) {
        skFatal('In den Ordner data/ kann nicht geschrieben werden. Bitte die Schreibrechte prüfen.');
    }
    @chmod($file, 0600);
    if (function_exists('opcache_invalidate')) @opcache_invalidate($file, true);
    return SK_DATA_DIR . '/' . $name;
}

/** Gibt es schon eine Datenbank? Ohne sie gibt es keine Konten, und nichts wird angelegt, nur weil jemand die Seite öffnet. */
function skHasDb(): bool {
    $f = skDbFile(false);
    return $f !== '' && is_file($f);
}

function skDb(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;
    if (!extension_loaded('pdo_sqlite')) skFatal('Die PHP-Erweiterung pdo_sqlite fehlt. Ohne sie gibt es keine Konten.');
    try {
        $pdo = new PDO('sqlite:' . skDbFile(true));
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $pdo->exec('PRAGMA synchronous = NORMAL');
        $ver = (int)$pdo->query('PRAGMA user_version')->fetchColumn();
        if ($ver < SK_SCHEMA) {
            try { $pdo->query('PRAGMA journal_mode = WAL')->fetchAll(); } catch (Throwable $e) {}
            skMigrate($pdo, $ver);
        }
    } catch (Throwable $e) {
        skFatal('Die Datenbank konnte nicht geöffnet werden.');
    }
    return $pdo;
}

function skMigrate(PDO $pdo, int $from): void {
    $pdo->beginTransaction();
    if ($from < 1) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
            pass TEXT NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, editor INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, csrf TEXT NOT NULL,
            expires INTEGER NOT NULL, touched INTEGER NOT NULL)");
        $pdo->exec("CREATE TABLE IF NOT EXISTS throttle (k TEXT PRIMARY KEY, fails INTEGER NOT NULL, last INTEGER NOT NULL)");
        // Abgleich: je Konto ein Dokument (id „u:<Nummer>“) und eins fürs ganze Haus (id „house“), jeweils JSON mit Zähler
        $pdo->exec("CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)");
    }
    $pdo->exec('PRAGMA user_version = ' . SK_SCHEMA);
    $pdo->commit();
}

function skQ(string $sql, array $args = []): PDOStatement {
    $st = skDb()->prepare($sql);
    $st->execute($args);
    return $st;
}
