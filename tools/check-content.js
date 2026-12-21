#!/usr/bin/env node
/* Schatzkiste – prüft die mitgelieferten Inhalte (app/content/<Sprache>.*.txt):
     - jede Zeile gehört zu einer Sammlung, jede Sammlung hat Einträge
     - nichts doppelt: innerhalb einer Sammlung kein Text zweimal (auch nicht mit anderen Satzzeichen oder Groß- und Kleinschreibung),
       längere Texte (ab vier Wörtern) auch nicht in zwei verschiedenen Sammlungen (Ausnahme: Liedtitel und Liedanfänge)
     - jede Übung aus modules.js findet ihre Sammlung
   Aufruf: node tools/check-content.js [Sprache] [--fix] [--stats]
   --fix entfernt Doppelte (der erste Eintrag bleibt), --stats zeigt die Zahl der Einträge je Sammlung. */
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'app', 'content');
const args = process.argv.slice(2), fix = args.includes('--fix'), stats = args.includes('--stats');
const lang = args.find(a => /^[a-z]{2}$/.test(a)) || 'de';
const norm = s => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const TAGS = /((?:\s+#[a-zäöüß0-9\-]+)+)\s*$/i;
/* Sammlungen, die sich Einträge teilen dürfen (dieselbe Frage für Erwachsene und Kinder, Wörter in mehreren Wortlisten) */
/* Ein Lied darf als Titel zum Ansingen und mit seiner Anfangszeile zum Weitersingen vorkommen: das sind zwei verschiedene Übungen */
const TITEL = ['liedtitel', 'kinderlieder'], songOk = (a, b) => a === 'lieder' && TITEL.includes(b) || b === 'lieder' && TITEL.includes(a);
const shareOk = (a, b) => a.replace(/-kinder$/, '') === b.replace(/-kinder$/, '') || songOk(a, b);

const files = fs.readdirSync(dir).filter(f => f.startsWith(lang + '.') && f.endsWith('.txt')).sort();
const cols = {}, seenIn = {}, seenAll = new Map();
let errors = 0, total = 0, removed = 0;
const err = m => { errors++; console.log('FEHLER  ' + m); };

for (const f of files) {
    const lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/), out = [];
    let cur = null;
    lines.forEach((raw, i) => {
        const line = raw.trim();
        if (!line || line === '#' || line.startsWith('# ')) { out.push(raw); return; }
        const sec = line.match(/^\[([a-z0-9\-]+)\]\s*(.*)$/);
        if (sec) { cur = sec[1]; cols[cur] = cols[cur] || 0; seenIn[cur] = seenIn[cur] || new Map(); out.push(raw); return; }
        const where = f + ':' + (i + 1);
        if (!cur) { err(where + ' Zeile vor der ersten Sammlung'); out.push(raw); return; }
        const body = line.replace(TAGS, '').trim(), x = body.split(/\s+\|\s+/)[0], n = norm(x);
        if (!n && !/\p{Extended_Pictographic}/u.test(x)) { err(where + ' leerer Eintrag'); out.push(raw); return; }
        const key = n || x;
        if (/\s\|\s*$/.test(body) || /^\|/.test(body)) err(where + ' leere Lösung am Zeilenende: ' + line);
        if (seenIn[cur].has(key)) { if (fix) { removed++; return; } err(where + ' doppelt in [' + cur + '] (schon in ' + seenIn[cur].get(key) + '): ' + x); }
        else if (n.split(' ').length >= 4 && seenAll.has(key) && !shareOk(seenAll.get(key).col, cur)) { if (fix) { removed++; return; } err(where + ' doppelt: [' + cur + '] und [' + seenAll.get(key).col + '] (' + seenAll.get(key).where + '): ' + x); }
        seenIn[cur].set(key, where);
        if (!seenAll.has(key)) seenAll.set(key, { col: cur, where });
        cols[cur]++; total++;
        out.push(raw);
    });
    if (fix) fs.writeFileSync(path.join(dir, f), out.join('\n').replace(/\n{3,}/g, '\n\n'));
}
for (const c in cols) if (!cols[c]) err('Sammlung [' + c + '] ist leer');

/* Jede Kartenübung braucht ihre Sammlung */
const mods = fs.readFileSync(path.join(__dirname, '..', 'app', 'assets', 'modules.js'), 'utf8');
const need = new Set();
for (const m of mods.matchAll(/^\s*M\('([a-z0-9\-]+)'[^\n]*$/gm)) {
    const line = m[0];
    if (!/\b(make|render):/.test(line)) need.add((line.match(/\bsrc: '([a-z0-9\-]+)'/) || [, m[1]])[1]);
    const k = line.match(/srcK: '([a-z0-9\-]+)'/); if (k) need.add(k[1]);
}
for (const src of [mods, 'gen.js', 'tools.js', 'runde.js'].map((s, i) => i ? fs.readFileSync(path.join(__dirname, '..', 'app', 'assets', s), 'utf8') : s)) {
    for (const m of src.matchAll(/SK\.items\(\[?((?:'[a-z0-9\-]+'(?:,\s*)?)+)\]?/g)) for (const id of m[1].matchAll(/'([a-z0-9\-]+)'/g)) if (!id[1].endsWith('-')) need.add(id[1]);
}
if (lang === 'de') for (const id of need) if (!cols[id]) err('Sammlung [' + id + '] fehlt (wird von einer Übung gebraucht)');

if (stats) for (const c of Object.keys(cols).sort()) console.log(String(cols[c]).padStart(5) + '  ' + c);
console.log(`${lang}: ${Object.keys(cols).length} Sammlungen, ${total} Einträge` + (fix ? `, ${removed} Doppelte entfernt` : '') + (errors ? `, ${errors} Fehler` : ', alles in Ordnung'));
process.exit(errors ? 1 : 0);
