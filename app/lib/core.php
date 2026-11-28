<?php
/* Schatzkiste – Grundlagen: Datenordner, Einstellungen, Kopfzeilen, Sprache des Servers, Dateilisten, Manifest */
defined('SK_VERSION') || exit;

function skNotFound(): void {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    exit("404\n");
}

/**
 * Einstellungen aus data/config.php. Fehlt die Datei, wird sie angelegt, samt data/ und einer .htaccess, die den Ordner sperrt.
 * Hier liegen der Stand der Updates und, sobald jemand Konten einrichtet, die Datenbank.
 * Was sich von Hand eintragen lässt, steht im Kopf der Datei.
 */
function skConfig(bool $reload = false): array {
    static $cfg = null;
    if ($cfg !== null && !$reload) return $cfg;
    $defaults = ['auto_update' => true];
    $file = SK_DATA_DIR . '/config.php';
    if (is_file($file)) {
        $c = @include $file;
        if (is_array($c)) return $cfg = $c + $defaults + ['writable' => true];
    }
    if (!is_dir(SK_DATA_DIR) && !@mkdir(SK_DATA_DIR, 0700, true) && !is_dir(SK_DATA_DIR)) {
        return $cfg = $defaults + ['writable' => false];   // ohne Schreibrechte läuft Schatzkiste trotzdem, nur ohne Updates von selbst
    }
    if (!is_file(SK_DATA_DIR . '/.htaccess')) {
        @file_put_contents(SK_DATA_DIR . '/.htaccess', "# Schatzkiste: Einstellungen des Servers, nichts davon darf von außen abrufbar sein.\n"
            . "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\nOptions -Indexes\n");
    }
    if (!is_file(SK_DATA_DIR . '/index.html')) @file_put_contents(SK_DATA_DIR . '/index.html', '');
    $php = "<?php\n"
        . "// Schatzkiste: automatisch angelegt. Einträge, die man hier von Hand ergänzen kann (Standardwerte in Klammern):\n"
        . "//   'auto_update' => false, keine automatischen Updates aus dem GitHub-Release (true = an).\n"
        . "//   'update_url' => '',     andere Adresse für Updates, '' schaltet sie ganz ab.\n"
        . "return array (\n);\n";
    $ok = @file_put_contents($file . '.tmp', $php, LOCK_EX) !== false && @rename($file . '.tmp', $file);
    if (!$ok) { @unlink($file . '.tmp'); return $cfg = $defaults + ['writable' => false]; }
    @chmod($file, 0600);
    return $cfg = $defaults + ['writable' => true];
}

function skIsHttps(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (int)($_SERVER['SERVER_PORT'] ?? 0) === 443;
}

function skHeaders(bool $html = false): void {
    if (headers_sent()) return;
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header('Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Resource-Policy: same-origin');
    if (skIsHttps()) header('Strict-Transport-Security: max-age=31536000');
    if ($html) {
        header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; "
            . "connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    } else {
        header('X-Robots-Tag: noindex, nofollow');
        header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    }
}

function h(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}

/** Sprache für die wenigen Texte, die der Server selbst schreibt: Deutsch für deutsche Geräte, sonst Englisch. Die App übersetzt sich selbst. */
function skLang(): string {
    $al = strtolower(trim((string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '')));
    return $al === '' || strncmp($al, 'de', 2) === 0 ? 'de' : 'en';
}
function skT(string $de, string $en): string {
    return skLang() === 'de' ? $de : $en;
}

/** Dateitypen, die über ?action=asset ausgeliefert werden */
function skAssetTypes(): array {
    return ['css' => 'text/css; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'svg' => 'image/svg+xml', 'png' => 'image/png', 'woff2' => 'font/woff2'];
}

/** Sprachen, für die es Inhalte gibt (app/content/xx.name.txt) */
function skContentLangs(): array {
    static $l = null;
    if ($l !== null) return $l;
    $l = [];
    foreach ((array)@glob(SK_APP . '/content/*.txt') as $f) {
        if (preg_match('~^([a-z]{2})\.[a-z0-9\-]+\.txt$~', basename($f), $m)) $l[$m[1]] = 1;
    }
    $l = array_keys($l);
    sort($l);
    return $l;
}

/** Alle Inhalte einer Sprache als ein Text: die Dateien hintereinander, so wie die App sie liest */
function skContent(string $lang): string {
    $out = '';
    $files = (array)@glob(SK_APP . '/content/' . $lang . '.*.txt');
    sort($files);
    foreach ($files as $f) $out .= rtrim((string)file_get_contents($f)) . "\n\n";
    return $out;
}

function skContentVersion(string $lang): string {
    $m = 0;
    foreach ((array)@glob(SK_APP . '/content/' . $lang . '.*.txt') as $f) $m = max($m, (int)@filemtime($f));
    return SK_VERSION . '-' . $m;
}

/** Übersetzungen der Oberfläche (app/assets/i18n-xx.js). Deutsch steckt im Code selbst. */
function skUiLangs(): array {
    $l = ['de'];
    foreach ((array)@glob(SK_APP . '/assets/i18n-*.js') as $f) {
        if (preg_match('~^i18n-([a-z]{2})\.js$~', basename($f), $m)) $l[] = $m[1];
    }
    return array_values(array_unique($l));
}

/** Kennung für den Stand einer Datei: Version plus Änderungszeit, damit der Browser nach jedem Update frisch lädt */
function skFileVersion(string $rel): string {
    return SK_VERSION . '-' . (int)@filemtime(SK_APP . '/' . $rel);
}
function skAssetUrl(string $f): string {
    return '?action=asset&f=' . $f . '&v=' . skFileVersion('assets/' . $f);
}
function skContentUrl(string $l): string {
    return '?action=content&l=' . $l . '&v=' . skContentVersion($l);
}

/** CSS ausliefern: Verweise auf Schriften bekommen die Versionskennung, damit sie genau so im Vorrat des Service Workers liegen */
function skCss(string $f): string {
    $css = (string)@file_get_contents(SK_APP . '/assets/' . $f);
    return (string)preg_replace_callback('~\?action=asset&f=([a-z0-9][a-z0-9\-]*\.woff2)~', function ($m) {
        return is_file(SK_APP . '/assets/' . $m[1]) ? skAssetUrl($m[1]) : $m[0];
    }, $css);
}

/** Was der Service Worker beim Installieren vorhält: die Seite, alle Dateien und die Listen aller Sprachen */
function skPrecacheList(): array {
    $out = ['./', '?action=manifest'];
    $types = skAssetTypes();
    foreach ((array)@glob(SK_APP . '/assets/*') as $f) {
        $b = basename($f);
        if ($b === 'sw.js' || !isset($types[strtolower((string)pathinfo($b, PATHINFO_EXTENSION))])) continue;
        $out[] = skAssetUrl($b);
    }
    foreach (skContentLangs() as $l) $out[] = skContentUrl($l);
    return $out;
}

/** Web-App-Manifest */
function skManifest(): array {
    return [
        'name' => 'Schatzkiste', 'short_name' => 'Schatzkiste', 'id' => './',
        'description' => skT('Werkzeugkasten für Beschäftigung, Gedächtnistraining und Gesprächsrunden. Groß, gut lesbar, auch offline.',
            'Toolbox for activities, memory training and conversation rounds. Big, easy to read, works offline.'),
        'start_url' => './', 'scope' => './', 'display' => 'standalone', 'orientation' => 'any', 'lang' => skLang(),
        'background_color' => '#f3f6f5', 'theme_color' => '#0f766e', 'categories' => ['education', 'health', 'lifestyle'],
        'icons' => [
            ['src' => skAssetUrl('icon-192.png'), 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any'],
            ['src' => skAssetUrl('icon-512.png'), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any'],
            ['src' => skAssetUrl('icon-maskable.png'), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable'],
            ['src' => skAssetUrl('icon.svg'), 'sizes' => 'any', 'type' => 'image/svg+xml', 'purpose' => 'any'],
        ],
    ];
}

/** Datei aus dem Netz holen (folgt Weiterleitungen, höchstens $max Bytes). Wirft bei jedem Fehler. */
function skHttpGet(string $url, int $max): string {
    if (!preg_match('~^https?://~i', $url)) throw new RuntimeException('bad url');
    $ua = 'Schatzkiste/' . SK_VERSION . ' (self-hosted)';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        $buf = '';
        curl_setopt_array($ch, [CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 60,
            CURLOPT_USERAGENT => $ua, CURLOPT_HTTPHEADER => ['Accept: application/vnd.github+json, application/octet-stream;q=0.9, */*;q=0.5'],
            CURLOPT_WRITEFUNCTION => function ($ch, $chunk) use (&$buf, $max) { $buf .= $chunk; return strlen($buf) > $max ? 0 : strlen($chunk); }]);
        $ok = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if (strlen($buf) > $max) throw new RuntimeException('too large');
        if ($ok === false || $code !== 200) throw new RuntimeException('HTTP ' . ($code ?: $err));
        return $buf;
    }
    if (!filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) throw new RuntimeException('no curl, no allow_url_fopen');
    $ctx = stream_context_create(['http' => ['method' => 'GET', 'header' => "User-Agent: $ua\r\nAccept: application/vnd.github+json, */*;q=0.5", 'timeout' => 60,
        'follow_location' => 1, 'max_redirects' => 5, 'ignore_errors' => true]]);
    $buf = @file_get_contents($url, false, $ctx, 0, $max + 1);
    $code = isset($http_response_header) && preg_match_all('~^HTTP/\S+\s+(\d+)~m', implode("\n", $http_response_header), $m) ? (int)end($m[1]) : 0;
    if ($buf === false || $code !== 200) throw new RuntimeException('HTTP ' . $code);
    if (strlen($buf) > $max) throw new RuntimeException('too large');
    return $buf;
}
