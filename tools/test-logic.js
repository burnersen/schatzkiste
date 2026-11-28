#!/usr/bin/env node
/* Schatzkiste – prüft die Logik ohne Browser: Inhalte lesen, Eigenes darüberlegen, ziehen ohne Wiederholung,
   zusammenführen beim Abgleich, und alle Aufgaben-Generatoren in allen Stufen (rechnen sie richtig, werfen sie nie einen Fehler?).
   Aufruf: node tools/test-logic.js */
'use strict';
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'app', 'assets'), C = path.join(__dirname, '..', 'app', 'content');

/* Das Nötigste vom Browser nachbauen */
class El { constructor() { this.dataset = {}; this.style = { setProperty() {} }; this.children = []; this.classList = { add() {}, toggle() {}, remove() {} }; } append() {} replaceChildren() {} prepend() {} setAttribute() {} addEventListener() {} }
const store = {};
global.window = global;
global.Element = El;
global.document = { documentElement: Object.assign(new El(), { dataset: { v: 'test', content: '{}', langs: '["de"]' } }), createElement: () => new El(), createElementNS: () => new El(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.matchMedia = () => ({ matches: false, addEventListener() {} });
for (const f of ['core.js', 'store.js', 'content.js', 'gen.js']) (0, eval)(fs.readFileSync(path.join(A, f), 'utf8'));
const SK = global.SK;
SK.ui = { fit() {} };

let fails = 0, n = 0;
const ok = (cond, what) => { n++; if (!cond) { fails++; console.log('FEHLER  ' + what); } };

/* Inhalte */
for (const f of fs.readdirSync(C).filter(f => f.startsWith('de.')).sort()) SK.parseContent(fs.readFileSync(path.join(C, f), 'utf8'));
ok(SK.col('sprichwoerter').items.length > 200, 'Sprichwörter sind geladen');
const sp = SK.col('sprichwoerter').items[0];
ok(sp.x && sp.a && sp.id, 'ein Eintrag hat Text, Lösung und Kennung');
const lb = SK.col('leben-elternhaus').items.find(i => i.x === 'Wo sind Sie geboren?');
ok(lb && lb.a === '' && lb.n.startsWith('War es'), 'leere Lösung mit Hinweis wird richtig gelesen');
ok(SK.items('quiz', { tag: 'garten' }).every(i => i.tags.includes('garten')), 'Filter nach Thema');
ok(SK.items('sprichwoerter', { lvl: 1 }).every(i => i.lvl === 1), 'Filter nach Stufe leicht');
ok(!SK.items('lebensphasen').some(i => i.x === 'leben-schweres'), 'behutsame Themen sind von Haus aus ausgeblendet');
SK.set.gentle = true;
ok(SK.items('lebensphasen').some(i => i.x === 'leben-schweres'), 'behutsame Themen erscheinen, wenn eingeschaltet');
SK.set.gentle = false;

/* Eigenes darüberlegen */
const before = SK.col('sprichwoerter').items.length;
SK.db.put('e:t1', { c: 'sprichwoerter', x: 'Eigener Spruch ...', a: 'eigenes Ende', g: ['leicht'] });
ok(SK.col('sprichwoerter').items.length === before + 1, 'eigener Eintrag erscheint in der Sammlung');
SK.db.put('o:' + sp.id, { hide: 1 });
ok(SK.col('sprichwoerter').items.length === before && !SK.col('sprichwoerter').items.some(i => i.id === sp.id), 'ausgeblendeter Eintrag wird nicht mehr gezogen');
ok(SK.col('sprichwoerter', true).items.some(i => i.id === sp.id && i.hidden), 'im Editor bleibt er sichtbar');
SK.db.put('o:' + sp.id, { x: 'Geändert ...', a: 'neu', n: '' });
ok(SK.col('sprichwoerter').items.find(i => i.id === sp.id).x === 'Geändert ...', 'geänderter Eintrag zeigt den eigenen Text');
SK.db.del('o:' + sp.id); SK.db.del('e:t1');
ok(SK.col('sprichwoerter').items.length === before && SK.col('sprichwoerter').items[0].x === sp.x, 'nach dem Zurücknehmen ist alles wie mitgeliefert');
SK.db.put('e:h1', { c: 'sprichwoerter', x: 'Vom Haus ...', a: 'für alle', g: [] }, 'house');
ok(SK.col('sprichwoerter').items.some(i => i.own === 'house'), 'Einträge des Hauses erscheinen');
SK.db.put('c:x1', { name: 'Meine Übung', icon: '⭐', drawer: 'wort' });
SK.db.put('e:x2', { c: 'c:x1', x: 'Frage', a: 'Antwort', g: [] });
ok(SK.col('c:x1').items.length === 1 && SK.col('c:x1').name === 'Meine Übung', 'eigene Sammlung mit Eintrag');

/* Ziehen ohne Wiederholung */
const pool = Array.from({ length: 30 }, (_, i) => ({ id: 'p' + i, x: String(i) }));
const seen = new Set();
for (let i = 0; i < 30; i++) seen.add(SK.draw('test', pool).id);
ok(seen.size === 30, 'in einem Durchgang kommt jeder Eintrag genau einmal');
let rep = 0, last = null;
for (let i = 0; i < 300; i++) { const d = SK.draw('test2', pool).id; if (d === last) rep++; last = d; }
ok(rep === 0, 'auch über mehrere Durchgänge nie zweimal hintereinander dasselbe');

/* Zusammenführen */
const [m, more] = SK.db.merge({ a: { x: 1, t: 5 }, b: { x: 'neu', t: 9 }, c: { del: 1, t: 8 } }, { b: { x: 'alt', t: 3 }, c: { x: 'da', t: 2 }, d: { x: 4, t: 1 } });
ok(m.a.x === 1 && m.b.x === 'neu' && m.c.del === 1 && m.d.x === 4 && more === true, 'beim Zusammenführen gewinnt je Eintrag der neuere Stand, Gelöschtes bleibt gelöscht');
ok(SK.db.merge({ a: { t: 1 } }, { a: { t: 1 }, b: { t: 2 } })[1] === false, 'ohne eigene Neuigkeiten muss nichts zurückgeschickt werden');
const exp = SK.db.exportAll();
ok(exp.app === 'schatzkiste' && exp.user['c:x1'], 'Sicherung enthält das Eigene');
ok(SK.db.importAll({ app: 'etwas anderes', user: {} }, 'merge') === -1, 'fremde Dateien werden nicht eingespielt');
SK.db.user = {};
ok(SK.db.importAll(exp, 'merge') > 0 && SK.col('c:x1').items.length === 1, 'Sicherung lässt sich wieder einspielen');

/* Generatoren: jede Stufe viele Male */
const ctx = id => ({ opt: (k, d) => d, mod: { id }, state: undefined });
const calc = q => { const m = q.match(/^([\d.]+) ([+−×:]) ([\d.]+) = \?$/); if (!m) return NaN; const a = +m[1].replace(/\./g, ''), b = +m[3].replace(/\./g, ''); return m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b; };
for (const lvl of [1, 2, 3]) {
    for (let i = 0; i < 400; i++) {
        const r = SK.gen.rechnen(ctx('rechnen'), lvl), want = calc(r.q), got = +r.a.replace(/\./g, '');
        if (!(want === got && Number.isInteger(got) && got >= 0)) { ok(false, `Kopfrechnen Stufe ${lvl}: ${r.q} → ${r.a}`); break; }
    }
    n++;
    for (const g of ['reihe', 'kette', 'einkauf', 'geld', 'uhr', 'salat', 'rueckwaerts', 'saetze', 'slf', 'zaehlen', 'suche', 'unterschied', 'muster', 'stroop', 'zahlenmerken', 'merkliste', 'kim', 'koffer', 'buchstabe', 'zahl', 'muenze', 'janein']) {
        try {
            const c = ctx(g);
            for (let i = 0; i < 60; i++) {
                const r = SK.gen[g](c, lvl);
                if (!r || r.q == null || (typeof r.q === 'string' && !r.q.trim())) throw new Error('leere Aufgabe');
                if (g === 'kette' && !/^\d/.test(r.a)) throw new Error('Rechenkette ohne ganze Zahl: ' + r.a);
                if (g === 'reihe' && !/^-?[\d.]+$/.test(r.a)) throw new Error('Zahlenreihe: ' + r.a);
                if (g === 'salat' && SK.norm(r.q.replace(/ /g, '')) === SK.norm(r.a)) throw new Error('Buchstabensalat nicht gemischt: ' + r.a);
                if (g === 'salat' && [...r.q.replace(/ /g, '')].sort().join('') !== [...r.a.toUpperCase()].sort().join('')) throw new Error('Buchstabensalat mit falschen Buchstaben: ' + r.a);
            }
            n++;
        } catch (e) { ok(false, `Generator ${g} Stufe ${lvl}: ${e.message}`); }
    }
}
console.log(`${n} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
