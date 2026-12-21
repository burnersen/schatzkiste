/* Schatzkiste – Inhalte: die mitgelieferten Textdateien lesen, Eigenes darüberlegen, ziehen ohne Wiederholung, suchen.

   Format der Dateien (app/content/<Sprache>.<Name>.txt):
     [id] Name der Sammlung #schlagwort     beginnt eine Sammlung
     Text | Lösung | Hinweis #leicht #garten    ein Eintrag pro Zeile, Lösung und Hinweis sind freiwillig
     # Bemerkung                            Zeilen mit # und Leerzeichen am Anfang werden überlesen
   Schlagworte am Zeilenende: #leicht oder #schwer für die Stufe (ohne Angabe mittel), alles andere sind Themen oder Rollen.
   Schlagworte an der Sammlung gelten für alle ihre Einträge. */
'use strict';
(() => {
    const SK = window.SK;
    const cols = new Map();   // id → { id, name, tags, items }
    let cache = new Map();
    SK.db.listeners.push(() => { cache = new Map(); });

    const TAGS = /((?:\s+#[a-zäöüß0-9\-]+)+)\s*$/i;
    const cut = line => {
        const m = line.match(TAGS);
        return m ? [line.slice(0, m.index).trim(), m[1].trim().split(/\s+/).map(x => x.slice(1).toLowerCase())] : [line.trim(), []];
    };
    const mkItem = (colId, text, tags) => {
        const p = text.split(/\s+\|(?=\s|$)/).map(v => v.trim());   // „Text | Lösung | Hinweis“, die Lösung darf leer bleiben: „Text | | Hinweis“
        const lvl = tags.includes('leicht') ? 1 : tags.includes('schwer') ? 3 : 2;
        return { id: SK.hash(colId + '|' + SK.norm(p[0])), x: p[0], a: p[1] || '', n: p[2] || '', lvl, tags: tags.filter(t => t !== 'leicht' && t !== 'schwer' && t !== 'mittel') };
    };

    SK.parseContent = text => {
        let cur = null;
        for (let line of text.split(/\r?\n/)) {
            line = line.trim();
            if (!line || line === '#' || line.startsWith('# ')) continue;
            const sec = line.match(/^\[([a-z0-9\-]+)\]\s*(.*)$/);
            if (sec) {
                const [name, tags] = cut(sec[2]);
                cur = cols.get(sec[1]);
                if (!cur) { cur = { id: sec[1], name: name || sec[1], tags, items: [] }; cols.set(cur.id, cur); }
                continue;
            }
            if (!cur) continue;
            const [body, tags] = cut(line);
            if (!body) continue;
            /* Jeder Eintrag braucht eine eigene Kennung, sonst klappt das Ziehen ohne Wiederholung nicht. Texte, die sich nur in
               Emojis oder Satzzeichen unterscheiden (Bilderrätsel, Symbole), bekommen ihre Kennung aus dem vollen Text. */
            const it = mkItem(cur.id, body, tags);
            if (!cur.ids) cur.ids = new Set(cur.items.map(x => x.id));
            if (cur.ids.has(it.id)) { const base = SK.hash(cur.id + '|' + it.x); it.id = base; for (let i = 2; cur.ids.has(it.id); i++) it.id = base + '-' + i; }
            cur.ids.add(it.id);
            cur.items.push(it);
        }
    };

    SK.loadContent = async lang => {
        cols.clear(); cache = new Map();
        const el = document.getElementById('sk-content-' + lang);
        let text = el ? el.textContent : '';
        if (!el && SK.contentUrls[lang]) {
            try { const r = await fetch(SK.contentUrls[lang]); if (r.ok) text = await r.text(); } catch (e) {}
        }
        SK.parseContent(text);
        return cols.size;
    };

    const ownItem = (e, layer) => {
        const r = e.rec, g = r.g || [];
        return { id: e.key, x: r.x || '', a: r.a || '', n: r.n || '', lvl: g.includes('leicht') ? 1 : g.includes('schwer') ? 3 : 2, tags: g.filter(t => t !== 'leicht' && t !== 'schwer'), own: layer };
    };

    /** Eine Sammlung so, wie sie gerade gilt: Mitgeliefertes mit Änderungen, dazu Eigenes. Mit all = true auch das Ausgeblendete (für den Editor). */
    SK.col = (id, all) => {
        const ck = id + (all ? '|all' : '');
        if (cache.has(ck)) return cache.get(ck);
        const base = cols.get(id);
        const ownCol = id.startsWith('c:') ? SK.db.get(id) : null;
        if (!base && !ownCol) { cache.set(ck, null); return null; }
        const out = { id, name: base ? base.name : ownCol.name, tags: base ? base.tags : [], builtin: !!base, items: [] };
        for (const it of base ? base.items : []) {
            const o = SK.db.get('o:' + it.id);
            if (o && o.hide && !all) continue;
            const x = o && o.x != null ? Object.assign({}, it, { x: o.x, a: o.a || '', n: o.n || '', edited: true }) : it;
            out.items.push(o && o.hide ? Object.assign({}, x, { hidden: true }) : x);
        }
        for (const e of SK.db.all('e:')) if (e.rec.c === id) {
            if (e.rec.hide && !all) continue;
            const it = ownItem(e, e.layer);
            out.items.push(e.rec.hide ? Object.assign(it, { hidden: true }) : it);
        }
        cache.set(ck, out);
        return out;
    };
    SK.colIds = () => [...cols.keys()].concat(SK.db.all('c:').map(x => x.key));
    SK.colName = id => { const c = SK.col(id); return c ? c.name : id; };

    /** Einträge einer oder mehrerer Sammlungen, gefiltert nach Stufe (1 leicht, 2 mittel, 3 schwer, 0 alle) und Schlagwort */
    SK.items = (ids, f) => {
        f = f || {};
        let out = [];
        for (const id of [].concat(ids)) { const c = SK.col(id); if (c) out = out.concat(c.items.map(it => it.col ? it : Object.assign({ col: id }, it))); }
        if (!SK.set.gentle) out = out.filter(it => !it.tags.includes('behutsam'));
        if (f.tag) out = out.filter(it => it.tags.includes(f.tag));
        if (f.lvl) { const l = out.filter(it => it.lvl <= f.lvl && (f.lvl < 3 || it.lvl >= 2)); if (l.length >= 5) out = l; }
        return out;
    };

    /* ---------- Ziehen ohne Wiederholung: je Stapel merkt sich das Gerät, was schon dran war ---------- */
    let piles = SK.ls.get('pile', {});
    const savePiles = SK.debounce(() => SK.ls.set('pile', piles), 400);
    const lastOf = {};
    /** Zieht einen Eintrag, der in diesem Durchgang noch nicht dran war. Ist alles durch, beginnt es von vorn.
        Mit SK.draw.ask = true geht das nicht stillschweigend: Dann kommt einmal null zurück, und SK.draw.ended sagt, welcher Stapel
        leer ist ({ key, total }). Die Übung zeigt dazu ihre Schlusskarte, das nächste Ziehen beginnt den neuen Durchgang. */
    SK.draw = (key, items) => {
        if (!items.length) return null;
        const ids = new Set(items.map(it => it.id));
        let seen = [...new Set((piles[key] || []).filter(id => ids.has(id)))];
        const seenSet = new Set(seen);
        let left = items.filter(it => !seenSet.has(it.id));
        SK.draw.wrapped = false;
        if (!left.length) {   // neue Runde, nur nicht gleich das Letzte noch einmal
            lastOf[key] = seen[seen.length - 1];
            seen = [];
            left = items;
            SK.draw.wrapped = true;
            if (SK.draw.ask) { SK.draw.ended = { key, total: ids.size }; piles[key] = []; savePiles(); return null; }
        }
        if (!seen.length && left.length > 1 && lastOf[key]) left = left.filter(it => it.id !== lastOf[key]);
        const it = SK.pick(left);
        seen.push(it.id);
        piles[key] = seen.slice(-4000);
        savePiles();
        return it;
    };
    /** Wie SK.draw, meldet aber das Ende eines Durchgangs: liefert { it } oder { ended: { key, total } } */
    SK.drawAsk = f => { SK.draw.ask = true; SK.draw.ended = null; try { return { it: f(), ended: SK.draw.ended }; } finally { SK.draw.ask = false; } };
    SK.pileInfo = (key, items) => { const ids = new Set(items.map(it => it.id)); return { seen: new Set((piles[key] || []).filter(id => ids.has(id))).size, total: ids.size }; };
    SK.pileReset = key => { delete piles[key]; savePiles(); };
    SK.pilesClear = () => { piles = {}; SK.ls.del('pile'); };

    /** Volltextsuche über alle Sammlungen: [{ col, item }] */
    SK.searchItems = (q, max) => {
        const words = SK.norm(q).split(' ').filter(Boolean);
        const out = [];
        if (!words.length) return out;
        for (const id of SK.colIds()) {
            const c = SK.col(id);
            if (!c) continue;
            for (const it of c.items) {
                const hay = ' ' + SK.norm(it.x + ' ' + it.a) + ' ';
                if (words.every(w => hay.includes(' ' + w))) { out.push({ col: c, item: it }); if (out.length >= (max || 60)) return out; }
            }
        }
        return out;
    };
    /** Zahl aller Einträge (für die Anzeige in den Einstellungen) */
    SK.countItems = () => { let n = 0; for (const id of SK.colIds()) { const c = SK.col(id); if (c) n += c.items.length; } return n; };
})();
