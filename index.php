<?php
/**
 * Schatzkiste – Werkzeugkasten für Beschäftigung, Gedächtnistraining und Gesprächsrunden, als App zum Selbsthosten
 *
 * Diese Datei ist nur der Einstieg: Einstellungen und Reihenfolge. Der eigentliche Code liegt in app/:
 *   app/lib/       Funktionen (Einstellungen, Kopfzeilen, Updates, Datenbank, Konten)
 *   app/routes/    die JSON-Aktionen für Konten und Abgleich
 *   app/views/     die Hauptseite
 *   app/assets/    CSS, JavaScript, Schriften, Symbole (werden über diese Datei ausgeliefert)
 *   app/content/   die mitgelieferten Inhalte, Textdateien je Sprache
 *
 * Die App läuft komplett im Browser und braucht kein Konto. Alles Eigene bleibt auf dem Gerät.
 * Wer ein Konto hat (der erste Benutzer ist Administrator und legt die weiteren an), bekommt zusätzlich
 * den Abgleich zwischen seinen Geräten und die gemeinsamen Inhalte des Hauses.
 * Der Code enthält KEINE Zugangsdaten. Alles Geheime liegt im Ordner data/, der nie veröffentlicht werden darf.
 * Nichts wird von fremden Servern nachgeladen.
 *
 * Lizenz: GNU Affero General Public License v3.0, siehe Datei LICENSE.
 */

error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Berlin');

define('SK_VERSION', '1.1.0');
define('SK_ROOT', __DIR__);
define('SK_APP', SK_ROOT . '/app');
define('SK_DATA_DIR', SK_ROOT . '/data');
define('SK_COOKIE', 'SKSESS');
define('SK_SESSION_DAYS', 180);    // so lange bleibt ein Gerät angemeldet, solange es benutzt wird
define('SK_MAX_USERS', 500);
define('SK_MAX_DOC', 3 << 20);     // größtes Dokument beim Abgleich (Bytes)

require SK_APP . '/lib/core.php';
require SK_APP . '/lib/update.php';
require SK_APP . '/lib/db.php';
require SK_APP . '/lib/auth.php';

$action = isset($_GET['action']) && is_string($_GET['action']) ? $_GET['action'] : '';

/* ---------- Dateien: CSS, JavaScript, Schriften, Symbole ---------- */
if ($action === 'asset') {
    $f = isset($_GET['f']) && is_string($_GET['f']) ? $_GET['f'] : '';
    $types = skAssetTypes();
    $ext = strtolower((string)pathinfo($f, PATHINFO_EXTENSION));
    if (!preg_match('~^[a-z0-9][a-z0-9\-]*\.[a-z0-9]+$~', $f) || !isset($types[$ext]) || !is_file(SK_APP . '/assets/' . $f)) skNotFound();
    skHeaders();
    header('Content-Type: ' . $types[$ext]);
    header('Cache-Control: ' . (isset($_GET['v']) ? 'public, max-age=31536000, immutable' : 'no-cache'));
    if ($ext === 'css') {
        echo skCss($f);   // Schriften im CSS bekommen ihre Versionskennung
        exit;
    }
    readfile(SK_APP . '/assets/' . $f);
    exit;
}

/* ---------- Mitgelieferte Inhalte einer Sprache (Textdateien, siehe app/content/) ---------- */
if ($action === 'content') {
    $l = isset($_GET['l']) && is_string($_GET['l']) ? $_GET['l'] : '';
    if (!in_array($l, skContentLangs(), true)) skNotFound();
    skHeaders();
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: ' . (isset($_GET['v']) ? 'public, max-age=31536000, immutable' : 'no-cache'));
    echo skContent($l);
    exit;
}

/* ---------- Service Worker: hält die ganze App vor, danach läuft sie ohne Netz ---------- */
if ($action === 'sw') {
    skHeaders();
    header("Content-Security-Policy: default-src 'none'; connect-src 'self'; frame-ancestors 'none'");
    header('Content-Type: text/javascript; charset=utf-8');
    header('Cache-Control: no-cache');
    echo 'const SK_V = ' . json_encode(SK_VERSION) . ";\n";
    echo 'const SK_FILES = ' . json_encode(skPrecacheList(), JSON_UNESCAPED_SLASHES) . ";\n";
    readfile(SK_APP . '/assets/sw.js');
    exit;
}

/* ---------- Web-App-Manifest: Name, Symbole, Farben für „Zum Home-Bildschirm“ ---------- */
if ($action === 'manifest') {
    skHeaders();
    header('Content-Type: application/manifest+json; charset=utf-8');
    header('Cache-Control: no-cache');
    echo json_encode(skManifest(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- Konten und Abgleich (JSON) ---------- */
if ($action === 'api') {
    require SK_APP . '/routes/api.php';
    exit;
}

if ($action !== '') skNotFound();

/* ---------- Die App ---------- */
skHeaders(true);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
ob_start();
require SK_APP . '/views/app.php';
$html = (string)ob_get_clean();
if (!filter_var(ini_get('zlib.output_compression'), FILTER_VALIDATE_BOOLEAN)) header('Content-Length: ' . strlen($html));
echo $html;
skAutoUpdate();   // höchstens alle 15 Minuten, erst nachdem die Seite ausgeliefert ist
