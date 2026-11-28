#!/usr/bin/env node
/* Schatzkiste – Übersetzungen prüfen und vorbereiten.
   Die Bedienung steht auf Deutsch im Code, jeder Text läuft durch SK.t('…'). Eine Sprachdatei app/assets/i18n-xx.js
   liefert zu jedem deutschen Text die Übersetzung:  window.SK_I18N.xx = { _name: 'English', 'Weiter': 'Next', … }
   Dazu gehören die Inhalte der Sprache als app/content/xx.*.txt. Erst wenn beides da ist, lässt sich die Sprache wählen.

     node tools/check-i18n.js            zählt die Texte und prüft vorhandene Sprachdateien auf Fehlendes
     node tools/check-i18n.js --template  schreibt eine Vorlage mit allen Texten nach dist/i18n-vorlage.js */
'use strict';
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'app', 'assets');
const keys = new Set();
const lit = /'((?:[^'\\\n]|\\.)*)'/g;
for (const f of fs.readdirSync(A).filter(f => f.endsWith('.js') && !f.startsWith('i18n-') && f !== 'sw.js')) {
    const src = fs.readFileSync(path.join(A, f), 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\\n]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
    /* Namen, Beschreibungen, Anleitungen und Regler der Übungen stehen als Daten da und werden beim Anzeigen übersetzt */
    if (f === 'modules.js' || f === 'runde.js' || f === 'look.js' || f === 'edit.js' || f === 'gen.js' || f === 'tools.js' || f === 'ui.js') {
        for (const m of src.matchAll(lit)) { const s = m[1].replace(/\\'/g, "'"); if (/[A-ZÄÖÜ]/.test(s[0] || '') && /[a-zäöüß]/.test(s) && s.length > 2 && !/^[A-Z][a-z]*[A-Z]/.test(s) && !/^(SK|Atkinson|Lexend|Nunito|Apple|Segoe|Noto|Content|Schatzkiste Null|Schatzkiste Fibel)/.test(s)) keys.add(s); }
        for (const m of src.matchAll(/\[\s*(?:'[^']*'|\d+)\s*,\s*'((?:[^'\\\n]|\\.)*)'\s*\]/g)) if (/[a-zäöüß]{2}/.test(m[1])) keys.add(m[1]);
    }
}
const all = [...keys].filter(k => k.trim() && !/^["#]/.test(k)).sort((a, b) => a.localeCompare(b, 'de'));
let errors = 0;
for (const f of fs.readdirSync(A).filter(f => /^i18n-[a-z]{2}\.js$/.test(f))) {
    const lang = f.slice(5, 7), win = {};
    try { new Function('window', fs.readFileSync(path.join(A, f), 'utf8'))(win); } catch (e) { console.log(`FEHLER  ${f}: ${e.message}`); errors++; continue; }
    const d = (win.SK_I18N || {})[lang];
    if (!d || !d._name) { console.log(`FEHLER  ${f}: window.SK_I18N.${lang} mit _name fehlt`); errors++; continue; }
    const missing = all.filter(k => !(k in d));
    console.log(`${lang}: ${all.length - missing.length} von ${all.length} Texten übersetzt` + (missing.length ? `, es fehlen zum Beispiel: ${missing.slice(0, 5).join(' | ')}` : ''));
    if (!fs.readdirSync(path.join(A, '..', 'content')).some(c => c.startsWith(lang + '.'))) console.log(`Hinweis  ${lang}: Es gibt noch keine Inhalte app/content/${lang}.*.txt, die Sprache lässt sich deshalb noch nicht wählen.`);
}
if (process.argv.includes('--template')) {
    const dist = path.join(__dirname, '..', 'dist');
    fs.mkdirSync(dist, { recursive: true });
    const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
    fs.writeFileSync(path.join(dist, 'i18n-vorlage.js'), "/* Schatzkiste – Vorlage für eine Übersetzung. Nach app/assets/i18n-xx.js kopieren (xx = Sprachkürzel), xx und _name anpassen, rechts übersetzen.\n   Fehlt ein Eintrag oder bleibt er leer, zeigt die App den deutschen Text. %s ist ein Platzhalter und bleibt stehen. */\n(function () {\n    'use strict';\n    const D = window.SK_I18N = window.SK_I18N || {};\n    D.xx = {\n        _name: 'English',\n        _locale: 'en-GB',\n        _alphabet: 'ABCDEFGHIJKLMNOPRSTW',\n        _alphabetFull: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',\n        _money: '£',\n" + all.map(k => '        ' + q(k) + ": '',").join('\n') + '\n    };\n})();\n');
    console.log('dist/i18n-vorlage.js geschrieben.');
}
console.log(`${all.length} Texte der Bedienung laufen durch die Übersetzung.`);
process.exit(errors ? 1 : 0);
