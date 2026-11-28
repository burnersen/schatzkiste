/* Schatzkiste – Aufgaben, die jedes Mal neu erzeugt werden: Rechnen, Zahlenreihen, Uhr, Geld, Suchbilder, Merkaufgaben, Ziehungen.
   Jede Funktion liefert eine Karte { q: Aufgabe (Text, Zeilen oder Baustein), a: Lösung, n: Hinweis, label, hideQ: erst zeigen, dann verdecken }.
   lvl: 1 leicht, 2 mittel, 3 schwer. */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, R = SK.between, G = SK.gen = {};
    const words = (ids, lvl) => SK.items(ids, { lvl });
    const sym = () => SK.items('symbole');

    /* ---------- Rechnen ---------- */
    const calc = (op, lvl) => {
        const top = [20, 100, 1000][lvl - 1];
        let a, b;
        if (op === '+') { a = R(1, top - 2); b = R(1, top - a); return [a + ' + ' + b, a + b]; }
        if (op === '-') { a = R(2, top); b = R(1, a - 1); return [a + ' − ' + b, a - b]; }
        const f = lvl === 1 ? [R(1, 5), R(1, 10)] : lvl === 2 ? [R(2, 10), R(2, 10)] : [R(3, 12), R(6, 25)];
        if (op === '×') return [f[0] + ' × ' + f[1], f[0] * f[1]];
        return [(f[0] * f[1]) + ' : ' + f[0], f[1]];
    };
    G.rechnen = (ctx, lvl) => {
        const set = ctx.opt('ops', 'mix');
        const ops = set === 'mix' ? ['+', '-', '×', ':'] : set === 'pm' ? ['+', '-'] : set === 'md' ? ['×', ':'] : [set];
        const [q, a] = calc(SK.pick(ops), lvl);
        return { q: q + ' = ?', a: SK.fmtNum(a), say: q.replace('−', t('minus')).replace('×', t('mal')).replace(':', t('geteilt durch')).replace('+', t('plus')) };
    };
    G.reihe = (ctx, lvl) => {
        const kinds = lvl === 1 ? ['add', 'sub', 'add'] : lvl === 2 ? ['add', 'sub', 'mul', 'alt', 'grow'] : ['mul', 'alt', 'grow', 'sq', 'fib', 'two'];
        const kind = SK.pick(kinds), s = [];
        let n = 5, rule = '';
        if (kind === 'add') { const d = lvl === 1 ? R(1, 5) : R(3, 12), a = R(1, 20); for (let i = 0; i <= n; i++) s.push(a + i * d); rule = t('immer plus %s', d); }
        else if (kind === 'sub') { const d = lvl === 1 ? R(1, 5) : R(3, 11), a = d * 6 + R(1, 30); for (let i = 0; i <= n; i++) s.push(a - i * d); rule = t('immer minus %s', d); }
        else if (kind === 'mul') { const d = R(2, 3), a = R(1, 4); for (let i = 0; i <= n; i++) s.push(a * d ** i); rule = t('immer mal %s', d); }
        else if (kind === 'alt') { const d1 = R(2, 9), d2 = R(1, 5), a = R(1, 20); let x = a; n = 6; for (let i = 0; i <= n; i++) { s.push(x); x += i % 2 ? -d2 : d1; } rule = t('abwechselnd plus %s und minus %s', d1, d2); }
        else if (kind === 'grow') { let x = R(1, 9); for (let i = 0; i <= n; i++) { s.push(x); x += i + 1; } rule = t('plus 1, plus 2, plus 3 und so weiter'); }
        else if (kind === 'sq') { const a = R(1, 4); for (let i = 0; i <= n; i++) s.push((a + i) ** 2); rule = t('die Quadratzahlen: %s mal %s, dann die nächste', a, a); }
        else if (kind === 'fib') { let a = R(1, 3), b = R(1, 4); n = 6; for (let i = 0; i <= n; i++) { s.push(a); [a, b] = [b, a + b]; } rule = t('jede Zahl ist die Summe der beiden davor'); }
        else { const d = R(2, 5), a = R(1, 5); let x = a; n = 6; for (let i = 0; i <= n; i++) { s.push(x); x = i % 2 ? x + d : x * 2; } rule = t('abwechselnd mal 2 und plus %s', d); }
        const last = s.pop();
        return { q: s.map(SK.fmtNum).join('   ') + '   ?', a: SK.fmtNum(last), n: t('Regel:') + ' ' + rule, label: 'Wie geht die Reihe weiter?' };
    };
    G.kette = (ctx, lvl) => {
        const steps = [3, 4, 6][lvl - 1];
        let x = R(2, lvl === 1 ? 10 : 20);
        const lines = [t('Start: %s', x)];
        for (let i = 0; i < steps; i++) {
            const ops = [];
            ops.push(['+', R(1, lvl === 1 ? 9 : 25)]);
            if (x > 3) ops.push(['-', R(1, Math.min(x - 1, lvl === 1 ? 9 : 20))]);
            if (x <= (lvl === 3 ? 60 : 25) && lvl > 1 || x <= 10) ops.push(['×', R(2, lvl === 3 ? 4 : 2)]);
            for (const d of [2, 3, 5, 10]) if (x % d === 0 && x / d > 1 && (lvl > 1 || d === 2)) ops.push([':', d]);
            const [op, v] = SK.pick(ops);
            x = op === '+' ? x + v : op === '-' ? x - v : op === '×' ? x * v : x / v;
            lines.push(({ '+': t('plus %s', v), '-': t('minus %s', v), '×': t('mal %s', v), ':': t('geteilt durch %s', v) })[op]);
        }
        return { q: lines, a: SK.fmtNum(x), label: 'Im Kopf mitrechnen, Schritt für Schritt', say: lines.join('. ') };
    };
    G.einkauf = (ctx, lvl) => {
        const goods = SK.sample(SK.items('preise'), lvl === 1 ? 2 : 3);
        if (!goods.length) return null;
        const price = g => { const p = parseFloat(String(g.a).replace(',', '.')) || 1; return lvl === 1 ? Math.max(1, Math.round(p)) : lvl === 2 ? Math.round(p * 2) / 2 : Math.round(p * 10) / 10; };
        const ps = goods.map(price), sum = Math.round(ps.reduce((a, b) => a + b, 0) * 100) / 100;
        const lines = goods.map((g, i) => g.x + ': ' + SK.money(ps[i]));
        if (lvl < 3) return { q: lines, a: SK.money(sum), label: 'Was kostet das zusammen?' };
        const note = [10, 20, 50].find(n => n > sum) || 100;
        return { q: lines.concat(t('Bezahlt wird mit %s.', SK.money(note))), a: SK.money(Math.round((note - sum) * 100) / 100), n: t('Zusammen kostet es %s.', SK.money(sum)), label: 'Wie viel Geld gibt es zurück?' };
    };

    /* ---------- Geld und Uhr als Bild ---------- */
    G.geld = (ctx, lvl) => {
        const pool = lvl === 1 ? [1, 2, 1, 2, 5] : lvl === 2 ? [.5, 1, 2, 5, 10, .2, .1] : [.01, .02, .05, .1, .2, .5, 1, 2, 5, 10, 20];
        const n = [3, 5, 7][lvl - 1], coins = [];
        for (let i = 0; i < n; i++) coins.push(SK.pick(pool));
        coins.sort((a, b) => b - a);
        const sum = Math.round(coins.reduce((a, b) => a + b, 0) * 100) / 100;
        const node = () => grown(h('div', { class: 'coins' }, coins.map(c => h('span', { class: 'coin ' + (c >= 5 ? 'note' : c >= 1 ? 'euro' : c >= .1 ? 'gold' : 'copper'), text: c >= 1 ? c + ' ' + SK.loc('_money') : Math.round(c * 100) + ' ct' }))));
        return { q: node, sig: coins.join(), a: SK.money(sum), label: 'Wie viel Geld ist das?', say: t('Wie viel Geld ist das?') };
    };
    const clockWords = (hh, m) => {
        const f = (window.SK_I18N || {})[SK.lang];
        if (f && f._clock) return f._clock(hh, m);
        const H = n => ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'][n % 12];
        const M = { 5: 'fünf', 10: 'zehn', 20: 'zwanzig' };
        if (m === 0) return (hh % 12 === 1 ? 'ein' : H(hh)) + ' Uhr';
        if (m === 15) return 'Viertel nach ' + H(hh);
        if (m === 30) return 'halb ' + H(hh + 1);
        if (m === 45) return 'Viertel vor ' + H(hh + 1);
        if (m === 25) return 'fünf vor halb ' + H(hh + 1);
        if (m === 35) return 'fünf nach halb ' + H(hh + 1);
        if (m < 25) return M[m] + ' nach ' + H(hh);
        return M[60 - m] + ' vor ' + H(hh + 1);
    };
    G.clockNode = (hh, m) => {
        const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('class', 'clock');
        const add = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); s.append(e); return e; };
        add('circle', { cx: 100, cy: 100, r: 96, class: 'face' });
        for (let i = 1; i <= 12; i++) {
            const a = i * Math.PI / 6;
            add('text', { x: 100 + 76 * Math.sin(a), y: 100 - 76 * Math.cos(a), class: 'num' }).textContent = i;
        }
        for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r1 = i % 5 ? 91 : 88; add('line', { x1: 100 + r1 * Math.sin(a), y1: 100 - r1 * Math.cos(a), x2: 100 + 95 * Math.sin(a), y2: 100 - 95 * Math.cos(a), class: i % 5 ? 'tick' : 'tick big' }); }
        const ha = (hh % 12 + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
        add('line', { x1: 100, y1: 100, x2: 100 + 48 * Math.sin(ha), y2: 100 - 48 * Math.cos(ha), class: 'hand hour' });
        add('line', { x1: 100, y1: 100, x2: 100 + 72 * Math.sin(ma), y2: 100 - 72 * Math.cos(ma), class: 'hand min' });
        add('circle', { cx: 100, cy: 100, r: 5, class: 'hub' });
        return s;
    };
    G.uhr = (ctx, lvl) => {
        const hh = R(1, 12), m = lvl === 1 ? SK.pick([0, 30]) : lvl === 2 ? SK.pick([0, 15, 30, 45]) : R(0, 11) * 5;
        const dig = x => hh2(x) + ':' + String(m).padStart(2, '0'), hh2 = x => String(x).padStart(2, '0');
        return { q: () => G.clockNode(hh, m), sig: hh + ':' + m, a: clockWords(hh, m), n: t('Auf der Digitaluhr: %s oder %s Uhr', dig(hh % 12), dig(hh % 12 + 12)), label: 'Wie spät ist es?', say: t('Wie spät ist es?') };
    };

    /* ---------- Wörter ---------- */
    const WORDS = ['woerter-dinge', 'woerter-natur'];
    G.salat = (ctx, lvl) => {
        const pool = words(WORDS).filter(w => { const n = w.x.length; return !/[\s\-]/.test(w.x) && (lvl === 1 ? n <= 5 : lvl === 2 ? n >= 5 && n <= 7 : n >= 7 && n <= 11); });
        const w = SK.draw('salat' + lvl, pool);
        if (!w) return null;
        const up = w.x.toUpperCase();
        let mix = up;
        for (let i = 0; i < 20 && (mix === up || mix[0] === up[0]); i++) mix = SK.shuffle([...up]).join('');
        return { q: [...mix].join(' '), a: w.x, n: lvl < 3 ? t('Das Wort beginnt mit %s.', up[0]) : '', label: 'Welches Wort steckt darin?', say: t('Welches Wort steckt darin?') };
    };
    G.rueckwaerts = (ctx, lvl) => {
        const pool = words(WORDS).filter(w => { const n = w.x.length; return !/[\s\-]/.test(w.x) && (lvl === 1 ? n <= 4 : lvl === 2 ? n >= 4 && n <= 6 : n >= 6 && n <= 9); });
        const w = SK.draw('rueck' + lvl, pool);
        if (!w) return null;
        const rev = [...w.x.toUpperCase()].reverse().join('');
        return ctx.opt('dir', 'lesen') === 'lesen' ? { q: rev, a: w.x, label: 'Rückwärts gelesen: Welches Wort ist das?' } : { q: w.x, a: [...rev].join(' '), label: 'Buchstabiert das Wort rückwärts' };
    };
    G.saetze = (ctx, lvl) => {
        const n = [3, 4, 5][lvl - 1], abc = SK.loc('_alphabet');
        const l = []; while (l.length < n) l.push(abc[SK.rnd(abc.length)]);
        return { q: l.join('   '), label: 'Bildet einen Satz: Jedes Wort beginnt mit einem dieser Buchstaben, in dieser Reihenfolge', n: '' };
    };
    G.zaehlen = (ctx, lvl) => {
        const s = SK.draw('zaehlen', SK.items('sprichwoerter').filter(x => x.a && (x.x + x.a).length < [45, 70, 120][lvl - 1]));
        if (!s) return null;
        const text = (s.x.replace(/\s*(\.\.\.|…)\s*$/, '') + ' ' + s.a).replace(/\s+/g, ' ');
        const count = c => [...text.toLowerCase()].filter(x => x === c).length;
        const cands = [...'enrstaihdu'].filter(c => count(c) >= 2);
        const c = SK.pick(cands.length ? cands : ['e']);
        return { q: text, a: String(count(c)), label: t('Wie oft kommt der Buchstabe %s vor?', c.toUpperCase()), say: t('Wie oft kommt der Buchstabe %s vor?', c.toUpperCase()) };
    };

    /* ---------- Suchbilder aus Symbolen ---------- */
    /* Ein Feld aus Symbolen. Mit free = true sucht es sich selbst die Aufteilung, die das Feld am besten füllt (hoch oder quer). */
    const CW = 1.45, CH = 1.3;   // Platz je Symbol in em, mit Abstand
    const grid = (cells, colsN, cls, free) => {
        const g = h('div', { class: 'symgrid ' + (cls || '') }, cells.map(c => h('span', { text: c })));
        g.style.setProperty('--n', colsN);
        g._fit = wrap => {
            const W = wrap.clientWidth, H = wrap.clientHeight;
            let c = colsN, size = Math.min(W / (colsN * CW), H / (Math.ceil(cells.length / colsN) * CH));
            if (free) { const b = SK.ui.grid(cells.length, W, H, CW / CH); c = b.cols; size = b.size / CH; }
            g.style.setProperty('--n', c);
            g.style.fontSize = Math.floor(size) + 'px';
        };
        return g;
    };
    const grown = (node, max) => { node._fit = () => SK.ui.grow(node, max); return node; };
    G.suche = (ctx, lvl) => {
        const [colsN, rows, kinds] = [[4, 3, 3], [6, 4, 4], [8, 5, 6]][lvl - 1];
        const s = SK.sample(sym(), kinds);
        if (s.length < 2) return null;
        const cells = []; for (let i = 0; i < colsN * rows; i++) cells.push(SK.pick(s).x);
        const target = s[0], n = cells.filter(c => c === target.x).length;
        return { q: () => grid(cells, colsN, '', true), sig: target.x + cells.join(), a: String(n), label: t('Wie oft ist %s zu sehen?', target.x + ' ' + target.a), say: t('Wie oft ist %s zu sehen?', target.a) };
    };
    G.unterschied = (ctx, lvl) => {
        const [colsN, rows] = [[3, 2], [4, 3], [5, 4]][lvl - 1];
        const s = SK.sample(sym(), colsN * rows + 1);
        if (s.length < colsN * rows + 1) return null;
        const a = s.slice(0, colsN * rows).map(x => x.x), b = [...a], i = SK.rnd(a.length);
        b[i] = s[s.length - 1].x;
        const two = () => {
            const ga = grid(a, colsN), gb = grid(b, colsN), box = h('div', { class: 'twogrids' }, ga, gb);
            /* nebeneinander oder übereinander, je nachdem, was die Symbole größer macht */
            box._fit = wrap => {
                const W = wrap.clientWidth, H = wrap.clientHeight, f = (w, hh) => Math.min(w / (colsN * CW + .6), hh / (rows * CH + .6));
                const side = f(W / 2 - 8, H), stack = f(W, H / 2 - 8);
                box.style.flexDirection = stack > side ? 'column' : 'row';
                box.style.fontSize = Math.floor(Math.max(side, stack)) + 'px';
            };
            return box;
        };
        return { q: two, sig: a.join() + i + b[i], a: t('Reihe %s, Platz %s', Math.floor(i / colsN) + 1, i % colsN + 1), n: a[i] + ' → ' + b[i], label: 'Ein Symbol ist anders. Welches?', say: t('Ein Symbol ist anders. Welches?') };
    };
    G.muster = (ctx, lvl) => {
        const pats = lvl === 1 ? ['AB', 'AAB', 'ABB'] : lvl === 2 ? ['ABC', 'AABB', 'ABAC', 'ABBC'] : ['ABCB', 'AABC', 'ABCD', 'ABACAD', 'AABBC'];
        const pat = SK.pick(pats), s = SK.sample(['🔴', '🟡', '🟢', '🔵', '🟣', '🟠', '⬛', '⭐', '🔺', '🟦', '💚', '🌙'], 4);
        const len = Math.max(7, pat.length * 2 + R(1, pat.length - 1)), seq = [];
        for (let i = 0; i <= len; i++) seq.push(s['ABCD'.indexOf(pat[i % pat.length])]);
        const last = seq.pop();
        return { q: () => grid(seq.concat('❓'), Math.min(seq.length + 1, 6), 'pattern', true), sig: seq.join() + last, a: last, label: 'Welches Zeichen kommt als nächstes?', say: t('Welches Zeichen kommt als nächstes?') };
    };
    G.stroop = (ctx, lvl) => {
        const cols = [['ROT', '#d11a1a'], ['BLAU', '#1d4ed8'], ['GRÜN', '#15803d'], ['GELB', '#e6b800'], ['SCHWARZ', '#111111'], ['LILA', '#7e22ce'], ['ORANGE', '#ea6a00']].slice(0, [4, 5, 7][lvl - 1]);
        const n = [1, 3, 6][lvl - 1], out = [];
        for (let i = 0; i < n; i++) { const w = SK.pick(cols), c = SK.pick(cols.filter(x => x !== w)); out.push([w, c]); }
        const node = () => grown(h('div', { class: 'stroop' }, out.map(([w, c]) => h('span', { text: t(w[0]), style: { color: c[1] } }))), 400);
        return { q: node, sig: JSON.stringify(out), a: out.map(([, c]) => t(c[0])).join(', '), label: 'Nicht lesen! Sagt die Farbe, in der das Wort geschrieben ist', say: ' ' };
    };

    /* ---------- Merken ---------- */
    G.zahlenmerken = (ctx, lvl) => {
        const st = ctx.state = ctx.state || { n: [3, 4, 6][lvl - 1] - 1 };
        st.n = Math.min(st.n + 1, 12);
        let d = ''; while (d.length < st.n) d += R(0, 9);
        return { q: [...d].join(' '), a: [...d].join(' '), hideQ: true, label: t('%s Ziffern merken, dann verdecken und aufsagen', st.n), say: [...d].join(', ') };
    };
    G.merkliste = (ctx, lvl) => {
        const n = ctx.opt('n', [5, 7, 10][lvl - 1]);
        const pool = SK.aud() === 'kinder' ? sym().map(s => ({ x: s.x + ' ' + s.a })) : words(WORDS).filter(w => w.x.length <= 10);
        const list = SK.sample(pool, n).map(w => w.x);
        return { q: list, a: list, hideQ: true, label: t('%s Wörter einprägen, dann verdecken und gemeinsam aufzählen', n), say: list.join(', ') };
    };
    G.kim = (ctx, lvl) => {
        const n = ctx.opt('n', [5, 8, 12][lvl - 1]);
        const s = SK.sample(sym(), n), gone = SK.pick(s), rest = SK.shuffle(s.filter(x => x !== gone));
        const colsN = Math.ceil(Math.sqrt(n * 1.5));
        return { q: () => grid(s.map(x => x.x), colsN, 'kim', true), sig: s.map(x => x.x).sort().join() + gone.x, coverQ: () => grid(rest.map(x => x.x), colsN, 'kim', true), a: gone.x + ' ' + gone.a, hideQ: true, solveLabel: 'Was fehlt?', label: 'Gut ansehen, dann verdecken: Ein Ding verschwindet', say: t('Gut ansehen. Gleich verschwindet ein Ding.') };
    };
    G.koffer = ctx => {
        const st = ctx.state = ctx.state || { list: [] };
        const d = SK.draw('koffer', SK.items('koffer'));
        if (!d) return null;
        const before = st.list.length;
        st.list.push(d.x);
        return { head: before ? t('… %s Dinge sind schon im Koffer, und dazu kommt:', before) : t('Ich packe meinen Koffer und nehme mit:'), q: d.x, a: [...st.list], solveLabel: 'Koffer öffnen', label: 'Reihum alles aufzählen, was schon im Koffer ist', say: d.x };
    };

    /* ---------- Ziehungen ---------- */
    G.zahl = ctx => {
        const max = ctx.opt('max', 10), items = Array.from({ length: max }, (_, i) => ({ id: String(i + 1), x: String(i + 1) }));
        const it = SK.draw('zahl' + max, items), pi = SK.pileInfo('zahl' + max, items);
        if (SK.draw.wrapped) SK.toast(t('Alle Zahlen waren dran. Es geht von vorn los.'));
        return { q: it.x, count: t('%s von %s gezogen', pi.seen, pi.total) };
    };
    G.muenze = () => ({ q: SK.rnd(2) ? [t('Kopf'), '🙂'] : [t('Zahl'), '1️⃣'] });
    G.janein = () => ({ q: SK.pick([t('Ja'), t('Nein'), t('Ja'), t('Nein'), t('Vielleicht')]) });

    /* Diese Aufgaben entstehen jedes Mal neu. Damit nichts doppelt kommt, merkt sich der Rahmen (SK.cardStage), was schon dran war. */
    for (const f of [G.rechnen, G.reihe, G.kette, G.einkauf, G.geld, G.uhr, G.saetze, G.suche, G.unterschied, G.muster, G.stroop, G.merkliste, G.kim]) f.uniq = true;
})();
