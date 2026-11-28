<?php
/* Schatzkiste – Updates von allein: höchstens alle 15 Minuten beim neuesten GitHub-Release nachsehen und eine neue Version
   gleich einspielen, nachdem die Seite ausgeliefert ist. Der Installer aus dem Release wird per Prüfsumme kontrolliert,
   die laufende Version vorher in data/update-prev.txt gelegt. Abschalten: 'auto_update' => false in data/config.php.
   Nach außen geht dabei nur die Frage an GitHub, nichts Persönliches. */
defined('SK_VERSION') || exit;

const SK_UPDATE_URL = 'https://api.github.com/repos/burnersen/schatzkiste/releases/latest';

function skUpdUrl(): string {
    $cfg = skConfig();
    return array_key_exists('update_url', $cfg) ? (string)$cfg['update_url'] : SK_UPDATE_URL;
}

/** Merkzettel der Updates (wann zuletzt nachgesehen, was gefunden) */
function skUpdState(?array $set = null): array {
    $file = SK_DATA_DIR . '/update.json';
    if ($set !== null) {
        @file_put_contents($file, json_encode($set, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
        @chmod($file, 0600);
        return $set;
    }
    $s = is_file($file) ? json_decode((string)@file_get_contents($file), true) : null;
    return is_array($s) ? $s : [];
}

/** Beim Release nachsehen: neueste Version, Adresse und Prüfsumme des Installers */
function skUpdCheck(): array {
    $url = skUpdUrl();
    if ($url === '') throw new RuntimeException('updates off');
    skUpdState(['at' => time()] + skUpdState());
    $j = json_decode(skHttpGet($url, 1 << 20), true);
    if (!is_array($j) || empty($j['tag_name'])) throw new RuntimeException('bad answer');
    $notes = (string)($j['body'] ?? '');
    $info = ['v' => preg_replace('~^(?:schatzkiste-|v)~i', '', (string)$j['tag_name']), 'page' => (string)($j['html_url'] ?? ''),
             'notes' => function_exists('mb_substr') ? mb_substr($notes, 0, 3000) : substr($notes, 0, 3000), 'url' => '', 'sha' => ''];
    foreach ((array)($j['assets'] ?? []) as $a) {
        if (is_array($a) && ($a['name'] ?? '') === 'schatzkiste-install.php') {
            $info['url'] = (string)($a['browser_download_url'] ?? '');
            if (preg_match('~^sha256:([0-9a-f]{64})$~', (string)($a['digest'] ?? ''), $m)) $info['sha'] = $m[1];
        }
    }
    if (!preg_match('~^[0-9][0-9A-Za-z.\-]*$~', $info['v'])) throw new RuntimeException('bad version');
    skUpdState(['at' => time(), 'info' => $info]);
    return $info;
}

/** Erlaubte Pfade im Paket: index.php, LICENSE und alles unter app/ */
function skPayloadPathOk(string $p): bool {
    return (bool)preg_match('~^(?:index\.php|LICENSE|app(?:/[A-Za-z0-9._\-]+)+)$~', $p) && strpos($p, '..') === false;
}

/** Dateien im Format des Installers: hinter „__halt_compiler();“ pro Zeile Pfad, SHA-256 und Inhalt (Base64). null = unbrauchbar. */
function skPayloadParse(string $raw): ?array {
    $pos = strpos($raw, '__halt_compiler();');
    $raw = $pos === false ? $raw : substr($raw, $pos + 18);
    $files = [];
    foreach (explode("\n", $raw) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') continue;
        $p = explode("\t", $line);
        if (count($p) !== 3 || !skPayloadPathOk($p[0])) return null;
        $bin = base64_decode($p[2], true);
        if ($bin === false || !hash_equals($p[1], hash('sha256', $bin))) return null;
        $files[$p[0]] = $bin;
    }
    return isset($files['index.php'], $files['app/lib/core.php'], $files['app/assets/app.js']) ? $files : null;
}

/** Die laufende Version in einer Datei festhalten (gleiches Format), damit man zu ihr zurückkann */
function skPayloadSave(string $file): void {
    $list = ['index.php', 'LICENSE'];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(SK_APP, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) if ($f->isFile()) $list[] = 'app/' . str_replace('\\', '/', substr($f->getPathname(), strlen(SK_APP) + 1));
    $out = '#Schatzkiste ' . SK_VERSION . "\n";
    foreach ($list as $path) {
        if (!is_file(SK_ROOT . '/' . $path) || !skPayloadPathOk($path)) continue;
        $bin = (string)file_get_contents(SK_ROOT . '/' . $path);
        $out .= $path . "\t" . hash('sha256', $bin) . "\t" . base64_encode($bin) . "\n";
    }
    if (@file_put_contents($file, $out, LOCK_EX) !== strlen($out)) throw new RuntimeException('cannot save current version');
    @chmod($file, 0600);
}

/** Dateien einspielen wie der Installer: alles erst unter Zwischennamen schreiben, dann umbenennen, Überbleibsel in app/ wegräumen */
function skPayloadInstall(array $files): void {
    $tmp = [];
    $fail = '';
    foreach ($files as $path => $bin) {
        $target = SK_ROOT . '/' . $path;
        $parent = dirname($target);
        if (!is_dir($parent) && !@mkdir($parent, 0755, true) && !is_dir($parent)) { $fail = $path; break; }
        $t = $target . '.tmp';
        if (@file_put_contents($t, $bin) !== strlen($bin)) { @unlink($t); $fail = $path; break; }
        $tmp[$t] = $target;
    }
    if ($fail === '') {
        foreach ($tmp as $t => $target) {
            if (!@rename($t, $target)) { $fail = substr($target, strlen(SK_ROOT) + 1); break; }
            @chmod($target, 0644);
            if (function_exists('opcache_invalidate')) @opcache_invalidate($target, true);
        }
    }
    foreach ($tmp as $t => $target) if (is_file($t)) @unlink($t);
    if ($fail !== '') throw new RuntimeException('cannot write ' . $fail);
    foreach (['lib', 'views', 'assets', 'content', 'routes', 'licenses'] as $sub) {
        foreach ((array)@glob(SK_APP . '/' . $sub . '/*') as $old) {
            if (is_file($old) && !isset($files['app/' . $sub . '/' . basename($old)])) @unlink($old);
        }
    }
}

/** Darf PHP die Programmdateien überschreiben? '' = ja, sonst der erste Pfad, bei dem es nicht geht */
function skUpdWritable(): string {
    foreach (['index.php', 'app', 'app/lib', 'app/views', 'app/assets', 'app/content', 'app/routes', 'app/licenses', 'app/lib/core.php', 'app/assets/app.js'] as $p) {
        if (file_exists(SK_ROOT . '/' . $p) && !is_writable(SK_ROOT . '/' . $p)) return $p;
    }
    return '';
}

/** Neueste Version holen, prüfen und einspielen */
function skUpdInstall(array $info): void {
    if ($info['url'] === '' || $info['sha'] === '') throw new RuntimeException('no verifiable installer');
    if (($w = skUpdWritable()) !== '') throw new RuntimeException('not writable: ' . $w);
    @set_time_limit(150);
    $bin = skHttpGet($info['url'], 16 << 20);
    if (!hash_equals($info['sha'], hash('sha256', $bin))) throw new RuntimeException('checksum mismatch');
    $files = skPayloadParse($bin);
    if (!$files || !preg_match("~define\\('SK_VERSION',\\s*'" . preg_quote($info['v'], '~') . "'\\)~", $files['index.php'])) {
        throw new RuntimeException('unusable installer');
    }
    skPayloadSave(SK_DATA_DIR . '/update-prev.txt');
    skPayloadInstall($files);
}

/** Höchstens alle 15 Minuten nachsehen, eine neue Version gleich einspielen. Läuft nach der ausgelieferten Seite.
    Eine Sperrdatei sorgt dafür, dass es nur einmal gleichzeitig passiert. */
function skAutoUpdate(): void {
    $cfg = skConfig();
    if (empty($cfg['auto_update']) || empty($cfg['writable']) || skUpdUrl() === '') return;
    if (time() - (int)(skUpdState()['at'] ?? 0) < 900) return;
    $lock = @fopen(SK_DATA_DIR . '/update.lock', 'c');
    if (!$lock) return;
    if (!flock($lock, LOCK_EX | LOCK_NB)) { fclose($lock); return; }
    try {
        ignore_user_abort(true);
        if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
        else { while (ob_get_level() > 0) @ob_end_flush(); @flush(); }
        if (time() - (int)(skUpdState()['at'] ?? 0) < 900) return;   // ein anderer Aufruf war schneller
        @set_time_limit(150);
        $info = skUpdCheck();
        if (version_compare($info['v'], SK_VERSION, '>')) skUpdInstall($info);
    } catch (Throwable $e) {
        error_log('Schatzkiste Update: ' . $e->getMessage());
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/* ---------- Update von Hand (Fenster „Update“ in der App) ---------- */

/** Zuletzt gesehene Release-Angaben, null = noch nie nachgesehen */
function skUpdInfo(): ?array {
    $i = skUpdState()['info'] ?? null;
    return is_array($i) && isset($i['v']) ? $i : null;
}
function skUpdNewer(?array $i): bool { return $i !== null && version_compare((string)$i['v'], SK_VERSION, '>'); }

/** Version, zu der man zurückkann ('' = keine) */
function skUpdPrev(): string {
    $f = SK_DATA_DIR . '/update-prev.txt';
    if (!is_file($f)) return '';
    $fp = @fopen($f, 'rb');
    $head = $fp ? (string)fgets($fp, 100) : '';
    if ($fp) fclose($fp);
    return preg_match('~^#Schatzkiste ([0-9][0-9A-Za-z.\-]*)~', $head, $m) ? $m[1] : '';
}

/** Zurück zur Version vor dem letzten Update */
function skUpdRollback(): string {
    $v = skUpdPrev();
    $files = $v !== '' ? skPayloadParse((string)file_get_contents(SK_DATA_DIR . '/update-prev.txt')) : null;
    if (!$files) throw new RuntimeException('no previous version');
    if (($w = skUpdWritable()) !== '') throw new RuntimeException('not writable: ' . $w);
    skPayloadInstall($files);
    @unlink(SK_DATA_DIR . '/update-prev.txt');
    return $v;
}

/** Einen Eintrag in data/config.php setzen, der Kopf mit den Erklärungen bleibt stehen */
function skConfigSet(string $key, $value): void {
    $file = SK_DATA_DIR . '/config.php';
    $cfg = skConfig();
    if (empty($cfg['writable'])) throw new RuntimeException('config not writable');
    $c = is_file($file) ? @include $file : [];
    if (!is_array($c)) $c = [];
    $c[$key] = $value;
    $head = '';
    foreach (explode("\n", is_file($file) ? (string)file_get_contents($file) : '') as $line) if (strpos($line, '//') === 0) $head .= $line . "\n";
    $php = "<?php\n" . $head . 'return ' . var_export($c, true) . ";\n";
    if (@file_put_contents($file . '.tmp', $php, LOCK_EX) === false || !@rename($file . '.tmp', $file)) { @unlink($file . '.tmp'); throw new RuntimeException('config not writable'); }
    @chmod($file, 0600);
    if (function_exists('opcache_invalidate')) @opcache_invalidate($file, true);
    skConfig(true);
}

/** Fehler der Update-Funktionen als verständlicher Satz */
function skUpdMsg(Throwable $e): string {
    $m = $e->getMessage();
    if ($m === 'updates off') return 'Updates sind auf diesem Server abgeschaltet (data/config.php).';
    if ($m === 'no verifiable installer') return 'Zu dieser Version gibt es keinen prüfbaren Installer. Bitte von Hand aktualisieren.';
    if (strpos($m, 'not writable: ') === 0) return 'PHP darf die Datei ' . substr($m, 14) . ' nicht überschreiben. Bitte die Schreibrechte im Ordner der Schatzkiste prüfen.';
    if ($m === 'checksum mismatch') return 'Die Prüfsumme der heruntergeladenen Datei stimmt nicht. Es wurde nichts verändert.';
    if ($m === 'unusable installer' || $m === 'bad answer' || $m === 'bad version') return 'Die Antwort von GitHub ist unbrauchbar. Es wurde nichts verändert.';
    if ($m === 'cannot save current version') return 'Die laufende Version ließ sich nicht sichern. Bitte die Schreibrechte von data/ prüfen.';
    if (strpos($m, 'cannot write ') === 0) return 'Die Datei ' . substr($m, 13) . ' ließ sich nicht schreiben. PHP braucht Schreibrechte im Ordner der Schatzkiste.';
    if ($m === 'no previous version') return 'Es gibt keine vorige Version.';
    if ($m === 'config not writable') return 'data/config.php ließ sich nicht schreiben.';
    if ($m === 'already newest') return 'Das ist schon die neueste Version.';
    return 'GitHub ist gerade nicht erreichbar (' . $m . ').';
}

/** Stand für das Fenster „Update“ */
function skUpdStatus(bool $admin, string $err = ''): array {
    $info = skUpdInfo();
    $cfg = skConfig();
    return ['have' => SK_VERSION, 'info' => $info, 'newer' => skUpdNewer($info), 'at' => (int)(skUpdState()['at'] ?? 0), 'auto' => !empty($cfg['auto_update']),
            'off' => skUpdUrl() === '', 'prev' => $admin ? skUpdPrev() : '', 'locked' => skUpdWritable(), 'admin' => $admin, 'error' => $err];
}
