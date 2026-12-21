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
for (const f of ['core.js', 'store.js', 'content.js', 'gen.js', 'print.js', 'hyph.js']) (0, eval)(fs.readFileSync(path.join(A, f), 'utf8'));
const SK = global.SK;
SK.ui = { fit() {} };

let fails = 0, n = 0;
const ok = (cond, what) => { n++; if (!cond) { fails++; console.log('FEHLER  ' + what); } };

/* Inhalte */
for (const f of fs.readdirSync(C).filter(f => f.startsWith('de.')).sort()) SK.parseContent(fs.readFileSync(path.join(C, f), 'utf8'));
ok(SK.col('sprichwoerter').items.length > 200, 'Sprichwörter sind geladen');
ok(SK.col('symbole').items.find(i => i.x === '🍎').id === SK.hash('symbole|'), 'neue Symbole stehen hinter den alten, sonst rutschen eigene Änderungen auf das falsche');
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

/* Durchgang zu Ende: mit drawAsk kommt genau einmal eine Pause, danach geht es neu gemischt von vorn los */
{
    const got = [], small = pool.slice(0, 5);
    for (let i = 0; i < 5; i++) { const r = SK.drawAsk(() => SK.draw('test3', small)); if (r.it && !r.ended) got.push(r.it.id); }
    ok(new Set(got).size === 5, 'Schlusskarte: vorher kommt jede Karte einmal und ohne Unterbrechung');
    const end = SK.drawAsk(() => SK.draw('test3', small));
    ok(end.it === null && end.ended && end.ended.total === 5, 'Schlusskarte: nach der letzten Karte wird das Ende gemeldet, mit Anzahl');
    const again = SK.drawAsk(() => SK.draw('test3', small));
    ok(again.it && !again.ended, 'Schlusskarte: danach beginnt der neue Durchgang');
    ok(!SK.draw.ask, 'Schlusskarte: das Nachfragen schaltet sich wieder aus');
}

/* Silbentrennung für die große Anzeige */
{
    const cut = w => { const i = SK.hyphBest(w); return i ? w.slice(0, i) + '-' + w.slice(i) : w; };
    for (const want of ['Kleider-schrank', 'Kartoffel-salat', 'Weihnachts-baum', 'Eisen-bahn']) ok(cut(want.replace('-', '')) === want, 'Trennung: ' + want + ', nicht ' + cut(want.replace('-', '')));
    let bad = '';
    for (const id of SK.colIds()) for (const it of SK.col(id).items) for (const w of (it.x + ' ' + (it.a || '')).match(/[A-Za-zÄÖÜäöüß]{10,}/g) || []) { const i = SK.hyphBest(w); if (i && (i < 2 || w.length - i < 2)) bad = cut(w); }
    ok(!bad, 'Trennung: nie bleibt ein einzelner Buchstabe allein ' + bad);
}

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
    for (const g of ['reihe', 'kette', 'einkauf', 'geld', 'uhr', 'salat', 'rueckwaerts', 'saetze', 'zaehlen', 'suche', 'unterschied', 'muster', 'stroop', 'zahlenmerken', 'merkliste', 'kim', 'koffer', 'zahl', 'muenze', 'janein']) {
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

/* Ziehen ohne Wiederholung: jede Zahl genau einmal pro Durchgang, jeder Eintrag einer Sammlung hat seine eigene Kennung */
{
    const c = ctx('zahl'), got = [];
    for (let i = 0; i < 10; i++) got.push(SK.gen.zahl(c).q);
    ok(new Set(got).size === 10, 'Zahl ziehen: zehn Mal gezogen, keine doppelt (' + got.join(',') + ')');
    const nxt = SK.gen.zahl(c).q;
    ok(nxt !== got[9] && SK.draw.wrapped, 'Zahl ziehen: neue Runde beginnt nicht mit der letzten Zahl');
    for (const id of SK.colIds()) { const col = SK.col(id); if (col && new Set(col.items.map(x => x.id)).size !== col.items.length) ok(false, 'Doppelte Kennungen in ' + id); }
    n++;
}

/* Drucken: Auswahl, Suche und das PDF. Ohne Browser gibt es keine Zeichenfläche, Emojis fallen hier also weg (lost zählt sie). */
SK.DRAWERS = { wort: { e: '', name: 'Wörter und Sprache' }, runde: { e: '', name: 'Gesprächsrunde und Biografie' }, wissen: { e: '', name: 'Wissen und Raten' } };
SK.builtinMods = [{ id: 'sprichwoerter', d: 'wort', name: 'Sprichwörter ergänzen', src: 'sprichwoerter' }, { id: 'quiz', d: 'wissen', name: 'Quiz', src: 'quiz' }];
{
    const P = SK.print, pdf = SK.pdf;
    const o0 = pdf.norm({ form: 'quatsch', sol: 'rueck', cols: 9, size: 99, per: 7, font: 'x' });
    ok(o0.form === 'liste' && o0.sol === 'neben' && o0.cols === 3 && o0.size === 2.6 && o0.per === 8 && o0.font === 'helvetica', 'Druck: ungültige Einstellungen werden berichtigt');
    ok(pdf.norm({ form: 'linien', sol: 'neben' }).sol === 'blatt', 'Druck: zum Ausfüllen stehen die Lösungen nie daneben');
    const cat = P.catalog();
    ok(cat.length > 100 && cat.every(e => e.n > 0), 'Druck: Katalog aller Sammlungen');
    const hit = P.search(cat, 'sprichw', '');
    ok(hit.length && hit[0].e.id === 'sprichwoerter' && !hit[0].hits, 'Druck: Suche findet Sammlung am Namen');
    ok(P.search(cat, 'sprichw', 'wissen').every(x => x.e.d === 'wissen'), 'Druck: Suche mit Schublade als Filter');
    ok(P.search(cat, 'bellende hunde', '').some(x => x.e.id === 'sprichwoerter' && x.hits > 0), 'Druck: Suche findet auch Einträge');
    ok(P.search(cat, 'xyzqqq', '').length === 0, 'Druck: Suche ohne Treffer');
    const order = new Map();
    const d1 = P.buildDocs(['sprichwoerter'], pdf.norm({ max: 20 }), order), d2 = P.buildDocs(['sprichwoerter'], pdf.norm({ max: 20 }), order);
    ok(d1[0].items.length === 20 && d1[0].items.map(i => i.id).join() === d2[0].items.map(i => i.id).join(), 'Druck: gemischte Auswahl bleibt stehen, bis neu gemischt wird');
    const dr = P.buildDocs(['sprichwoerter'], pdf.norm({ max: 5, order: 'reihe' }), order);
    ok(dr[0].items.map(i => i.id).join() === SK.items('sprichwoerter').slice(0, 5).map(i => i.id).join(), 'Druck: Reihenfolge wie in der Sammlung');
    ok(P.buildDocs(['sprichwoerter'], pdf.norm({ max: 0, lvl: 1 }), order)[0].items.every(i => i.lvl === 1), 'Druck: Filter nach Stufe');
    ok(P.buildDocs(['gibt-es-nicht'], pdf.norm({}), order).length === 0, 'Druck: unbekannte Sammlung wird übergangen');

    /** Prüft die Datei: Kopf, Querverweise zeigen auf die richtigen Stellen, Seitenzahl stimmt */
    const valid = (bytes, pages) => {
        const s = Buffer.from(bytes).toString('latin1');
        if (!s.startsWith('%PDF-1.4') || !s.trimEnd().endsWith('%%EOF')) return 'Kopf oder Ende fehlt';
        const x = +s.match(/startxref\n(\d+)/)[1];
        if (!s.startsWith('xref', x)) return 'startxref zeigt daneben';
        const offs = [...s.slice(x).matchAll(/^(\d{10}) 00000 n /gm)].map(m => +m[1]);
        if (!offs.length || !offs.every((at, i) => s.startsWith((i + 1) + ' 0 obj', at))) return 'Querverweis zeigt daneben';
        if (+s.match(/\/Count (\d+)/)[1] !== pages || (s.match(/\/Type \/Page /g) || []).length !== pages) return 'Seitenzahl stimmt nicht';
        return '';
    };
    const data = (ids, o) => ({ docs: P.buildDocs(ids, pdf.norm(o), order), opt: o, brand: 'Schatzkiste', page: (i, k) => 'Seite ' + i + ' von ' + k });
    const inside = lay => lay.ops.every(p => p.every(op => op.k === 'l' ? op.x1 >= 0 && op.x2 <= lay.width + .1 && op.y1 >= 0 && op.y2 <= lay.height : op.x >= 0 && op.x <= lay.width && op.y >= 0 && op.y <= lay.height));
    const texts = lay => lay.ops.map(p => p.filter(op => op.k === 't').map(op => op.s).join(' ')).join(' ');
    const l1 = pdf.layout(data(['sprichwoerter'], { max: 10, order: 'reihe', size: 1 }));
    ok(l1.pages === 1 && valid(l1.bytes(), 1) === '', 'Druck: eine Liste ergibt ein gültiges PDF mit einer Seite' + valid(l1.bytes(), 1));
    const first = SK.items('sprichwoerter')[0];
    ok(texts(l1).includes(first.x.split(' ')[0]) && texts(l1).includes(first.a.split(' ')[0]) && texts(l1).includes('10.'), 'Druck: Text, Lösung und Nummer stehen auf dem Blatt');
    ok(!texts(pdf.layout(data(['sprichwoerter'], { max: 3, order: 'reihe', sol: 'ohne' }))).includes(SK.items('sprichwoerter')[0].a), 'Druck: ohne Lösungen steht keine Lösung da');
    ok(pdf.layout(data(['sprichwoerter'], { form: 'karten', per: 8, max: 20 })).pages === 3, 'Druck: 20 Karten zu je 8 ergeben 3 Seiten');
    ok(pdf.layout(data(['sprichwoerter'], { form: 'karten', per: 8, max: 20, sol: 'rueck' })).pages === 6, 'Druck: mit Rückseiten doppelt so viele Seiten');
    ok(pdf.layout(data(['sprichwoerter', 'quiz'], { max: 5, newpage: true })).pages === 2, 'Druck: jede Sammlung auf einem neuen Blatt');
    ok(pdf.layout(data(['sprichwoerter', 'quiz'], { max: 5 })).pages === 1, 'Druck: mehrere Sammlungen hintereinander auf einem Blatt');
    const lb = pdf.layout(data(['sprichwoerter'], { max: 5, sol: 'blatt', num: false }));
    ok(lb.pages === 2 && texts(lb).includes('1.'), 'Druck: Lösungsblatt auf eigener Seite, Nummern kommen dann von selbst');
    ok(pdf.layout({ docs: [], opt: {} }).pages === 1 && valid(pdf.layout({ docs: [], opt: {} }).bytes(), 1) === '', 'Druck: ohne Auswahl ein leeres, gültiges Blatt');
    const odd = pdf.layout({ docs: [{ name: 'Sonder (Klammer) \\ Zeichen', items: [{ x: 'Łódź „Gänsefüßchen“ … € ½ ' + 'Donaudampfschifffahrtsgesellschaftskapitän'.repeat(6), a: '🍎' }, { x: '', a: '' }] }], opt: { cols: 3, size: 2.6 } });
    ok(valid(odd.bytes(), odd.pages) === '' && inside(odd) && texts(odd).includes('Lódz') && odd.lost === 1, 'Druck: Sonderzeichen, Klammern und überlange Wörter');
    let combos = 0, bad = '';
    for (const form of ['liste', 'linien', 'karten']) for (const sol of pdf.SOLS[form]) for (const cols of [1, 2, 3]) for (const land of [false, true]) for (const size of [.7, 1.3, 2.6]) {
        const o = { form, sol, cols, land, size, per: [2, 6, 12][cols - 1], lines: cols, max: 30, space: [.5, 1, 2][cols - 1], font: ['helvetica', 'times', 'courier'][cols - 1] };
        try { const lay = pdf.layout(data(['sprichwoerter', 'leben-elternhaus'], o)), v = valid(lay.bytes(), lay.pages); if (v || !inside(lay)) bad = JSON.stringify(o) + ' ' + (v || 'Zeichnung außerhalb des Blatts'); } catch (e) { bad = JSON.stringify(o) + ' ' + e.message; }
        combos++;
    }
    ok(!bad, 'Druck: alle ' + combos + ' Kombinationen der Einstellungen ergeben ein gültiges PDF ' + bad);
    const all = pdf.layout(data(cat.map(e => e.id), { max: 0, cols: 2, size: .8, order: 'reihe' }));
    ok(all.pages > 100 && valid(all.bytes(), all.pages) === '', 'Druck: alle Sammlungen auf einmal');
}
console.log(`${n} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
