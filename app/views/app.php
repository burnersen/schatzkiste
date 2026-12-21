<?php
/* Schatzkiste – Hauptseite. Nur das Gerüst, alles Weitere bauen die Skripte. Texte übersetzt die App selbst (i18n-xx.js).
   Mit SK_INLINE (tools/build-release.php) entsteht daraus eine einzige HTML-Datei, die ohne Server läuft:
   CSS, Schriften, Skripte, Symbole und Inhalte stecken dann direkt in der Seite. */
defined('SK_VERSION') || exit;
$skInline = defined('SK_INLINE') && SK_INLINE;
$skFile = function (string $f): string { return (string)file_get_contents(SK_APP . '/assets/' . $f); };
$skData = function (string $f, string $type) use ($skFile): string { return 'data:' . $type . ';base64,' . base64_encode($skFile($f)); };
$skSrc = function (string $f, string $type) use ($skInline, $skData): string { return h($skInline ? $skData($f, $type) : skAssetUrl($f)); };
$skScript = function (string $f, bool $defer = true) use ($skInline, $skFile): string {
    if ($skInline) return '<script>' . str_replace('</script', '<\/script', $skFile($f)) . "</script>\n";
    return '<script' . ($defer ? ' defer' : '') . ' src="' . h(skAssetUrl($f)) . "\"></script>\n";
};
$skContent = [];
foreach (skContentLangs() as $l) $skContent[$l] = $skInline ? '' : skContentUrl($l);
$skScripts = [];
foreach (skUiLangs() as $l) if ($l !== 'de') $skScripts[] = 'i18n-' . $l . '.js';
array_push($skScripts, 'core.js', 'store.js', 'content.js', 'hyph.js', 'look.js', 'ui.js', 'gen.js', 'tools.js', 'runde.js', 'edit.js', 'print.js', 'sync.js', 'modules.js', 'app.js');
?><!DOCTYPE html>
<html lang="<?= skLang() ?>" data-v="<?= h(SK_VERSION) ?>" data-content="<?= h(json_encode($skContent, JSON_UNESCAPED_SLASHES)) ?>" data-langs="<?= h(json_encode(skUiLangs())) ?>"<?= $skInline ? ' data-offline="1"' : '' ?>>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="description" content="<?= h(skT('Schatzkiste: Werkzeugkasten für Beschäftigung, Gedächtnistraining und Gesprächsrunden mit Senioren, Menschen mit Demenz und Kindern. Groß, gut lesbar, kostenlos, ohne Werbung und auch offline als App.', 'Schatzkiste: a toolbox for activities, memory training and conversation rounds with seniors, people with dementia and children. Big, easy to read, free, ad-free and works offline as an app.')) ?>">
<meta name="theme-color" content="#0f766e">
<meta name="color-scheme" content="light dark">
<meta name="application-name" content="Schatzkiste">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Schatzkiste">
<meta name="format-detection" content="telephone=no">
<title>Schatzkiste</title>
<?php if (!$skInline): ?>
<link rel="manifest" href="?action=manifest">
<?php endif; ?>
<link rel="icon" href="<?= $skSrc('icon.svg', 'image/svg+xml') ?>" type="image/svg+xml">
<link rel="apple-touch-icon" href="<?= $skSrc('icon-180.png', 'image/png') ?>">
<?php if ($skInline): ?>
<style><?= preg_replace_callback('~\?action=asset&f=([a-z0-9\-]+\.woff2)~', function ($m) use ($skData) { return $skData($m[1], 'font/woff2'); }, $skFile('app.css')) ?></style>
<?php else: ?>
<link rel="stylesheet" href="<?= h(skAssetUrl('app.css')) ?>">
<?php endif; ?>
<?= $skScript('boot.js', false) ?>
<?php foreach ($skScripts as $s) echo $skScript($s); ?>
<?php if ($skInline): foreach (skContentLangs() as $l): ?>
<script type="text/plain" id="sk-content-<?= $l ?>"><?= str_replace('</script', '<\/script', skContent($l)) ?></script>
<?php endforeach; endif; ?>
</head>
<body>
<div id="app"></div>
<div id="layer"></div>
<div id="toast" class="toast" hidden></div>
<div id="live" class="sr" aria-live="polite"></div>
<noscript><p class="noscript">Schatzkiste braucht JavaScript. / Schatzkiste needs JavaScript.</p></noscript>
</body>
</html>
