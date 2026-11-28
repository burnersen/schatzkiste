/* Schatzkiste – Inhalte bearbeiten: jede Sammlung anpassen (Einträge ausblenden, ändern, eigene hinzufügen, löschen),
   eigene Übungen anlegen, Sammlungen als Text teilen, drucken. Mitgelieferte Dateien bleiben unberührt, alles Eigene liegt als Schicht darüber. */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, ui = SK.ui, E = SK.edit = {};

    const LVL = [['leicht', 'leicht'], ['', 'mittel'], ['schwer', 'schwer']];
    /** Gibt es diesen Text schon? Liefert den Namen der Sammlung oder '' */
    const dupe = (x, colId, skipId) => {
        const n = SK.norm(x);
        if (!n) return '';
        const c = SK.col(colId, true);
        if (c && c.items.some(it => it.id !== skipId && SK.norm(it.x) === n)) return c.name;
        return '';
    };
    const parseLine = line => { const m = line.match(/((?:\s+#[a-zäöüß0-9\-]+)+)\s*$/i); const g = m ? m[1].trim().split(/\s+/).map(x => x.slice(1).toLowerCase()) : []; const p = (m ? line.slice(0, m.index) : line).split(/\s+\|\s+|\t/); return { x: (p[0] || '').trim(), a: (p[1] || '').trim(), n: (p[2] || '').trim(), g }; };
    const toLine = it => [it.x, it.a, it.n].filter((v, i, arr) => v || arr.slice(i + 1).some(Boolean)).join(' | ') + (it.lvl === 1 ? ' #leicht' : it.lvl === 3 ? ' #schwer' : '') + it.tags.map(g => ' #' + g).join('');

    /** Fenster zum Ändern oder Anlegen eines Eintrags */
    const itemForm = (colId, it, done) => {
        const x = h('textarea', { rows: 3, value: it ? it.x : '' }), a = h('textarea', { rows: 2, value: it ? it.a : '' }), n = h('input', { type: 'text', value: it ? it.n : '', maxlength: 300 });
        let lvl = it ? (it.lvl === 1 ? 'leicht' : it.lvl === 3 ? 'schwer' : '') : '';
        let house = it ? it.own === 'house' : false;
        const tags = h('input', { type: 'text', value: it ? it.tags.join(' ') : '', maxlength: 100, placeholder: t('zum Beispiel garten winter') });
        const save = () => {
            const text = x.value.trim().replace(/\s+/g, ' ');
            if (!text) return SK.toast(t('Der Text fehlt.'));
            const d = dupe(text, colId, it ? it.id : null);
            if (d) return SK.toast(t('Das gibt es schon in „%s“.', d));
            const g = tags.value.toLowerCase().split(/[\s,#]+/).filter(v => /^[a-zäöüß0-9\-]+$/.test(v)).concat(lvl ? [lvl] : []);
            const rec = { c: colId, x: text, a: a.value.trim().replace(/\s+/g, ' '), n: n.value.trim(), g };
            const layer = house ? 'house' : 'user';
            if (it && it.own) { if (it.own !== layer) SK.db.del(it.id, it.own); SK.db.put(it.id, rec, layer); }
            else if (it) SK.db.put('o:' + it.id, { x: rec.x, a: rec.a, n: rec.n }, layer);
            else SK.db.put('e:' + SK.uid(), rec, layer);
            s.close(); done();
        };
        const s = ui.sheet(it ? t('Eintrag ändern') : t('Neuer Eintrag'), h('div', { class: 'form' },
            ui.field(t('Text oder Frage'), x), ui.field(t('Lösung (freiwillig)'), a, t('Erscheint erst beim Antippen.')), ui.field(t('Hinweis oder Erklärung (freiwillig)'), n),
            !it || it.own ? h('h3', { text: t('Stufe') }) : null, !it || it.own ? ui.seg(LVL.map(([v, l]) => [v, t(l)]), lvl, v => { lvl = v; }) : null,
            !it || it.own ? ui.field(t('Themen (freiwillig)'), tags, t('Darüber findet die Gesprächsrunde den Eintrag.')) : null,
            SK.sync.canHouse() ? ui.check(t('Für alle im Haus bereitstellen'), house, v => { house = v; }) : null,
            it && it.edited ? ui.btn(t('Zurück auf den mitgelieferten Text'), () => { SK.db.del('o:' + it.id, 'user'); if (SK.sync.canHouse()) SK.db.del('o:' + it.id, 'house'); s.close(); done(); }) : null),
            { foot: [ui.btn(t('Abbrechen'), () => s.close()), ui.btn(t('Speichern'), save, 'primary')] });
    };

    /** Mehrere Einträge auf einmal einfügen */
    const bulk = (colId, done) => {
        const ta = h('textarea', { rows: 10, placeholder: t('Morgenstund hat … | Gold im Mund') });
        let house = false;
        const s = ui.sheet(t('Mehrere einfügen'), h('div', { class: 'form' },
            ui.field(t('Ein Eintrag pro Zeile'), ta, t('Hinter einem senkrechten Strich | steht die Lösung, hinter einem zweiten ein Hinweis. Zwei Spalten aus einer Tabelle gehen auch.')),
            SK.sync.canHouse() ? ui.check(t('Für alle im Haus bereitstellen'), false, v => { house = v; }) : null),
            { foot: [ui.btn(t('Abbrechen'), () => s.close()), ui.btn(t('Einfügen'), () => {
                let ok = 0, skip = 0;
                const seen = new Set();
                for (const line of ta.value.split('\n')) {
                    const p = parseLine(line.trim());
                    if (!p.x || p.x.startsWith('[')) continue;
                    if (seen.has(SK.norm(p.x)) || dupe(p.x, colId)) { skip++; continue; }
                    seen.add(SK.norm(p.x));
                    SK.db.put('e:' + SK.uid(), { c: colId, x: p.x, a: p.a, n: p.n, g: p.g }, house ? 'house' : 'user');
                    ok++;
                }
                SK.toast(t('%s eingefügt.', ok) + (skip ? ' ' + t('%s gab es schon.', skip) : ''));
                s.close(); done();
            }, 'primary')] });
    };

    /** Eine Sammlung bearbeiten */
    E.open = colId => {
        const body = h('div', { class: 'editor' });
        const list = h('div', { class: 'elist' });
        const q = h('input', { type: 'search', placeholder: t('In dieser Sammlung suchen'), 'aria-label': t('Suchen') });
        const count = h('p', { class: 'hint' });
        const ownCol = colId.startsWith('c:');
        const draw = () => {
            const c = SK.col(colId, true);
            if (!c) return;
            const n = SK.norm(q.value);
            const items = c.items.filter(it => !n || SK.norm(it.x + ' ' + it.a).includes(n));
            count.textContent = t('%s Einträge, davon %s eigene und %s ausgeblendet.', c.items.length, c.items.filter(i => i.own).length, c.items.filter(i => i.hidden).length);
            list.replaceChildren(...items.slice(0, 400).map(it => {
                const cb = h('input', { type: 'checkbox', checked: !it.hidden, 'aria-label': t('Wird gezogen'), onchange: () => {
                    if (it.own) SK.db.put(it.id, Object.assign({}, SK.db.get(it.id, it.own), { hide: cb.checked ? undefined : 1 }), it.own);
                    else if (cb.checked) { const o = SK.db.get('o:' + it.id); if (o && o.x != null) SK.db.put('o:' + it.id, { x: o.x, a: o.a, n: o.n }); else SK.db.del('o:' + it.id); }
                    else SK.db.put('o:' + it.id, Object.assign({}, SK.db.get('o:' + it.id) || {}, { hide: 1 }));
                    draw();
                } });
                return h('div', { class: 'row erow' + (it.hidden ? ' off' : '') }, cb,
                    h('div', { class: 'tx' }, h('b', { text: it.x }), it.a ? h('small', { text: '→ ' + it.a }) : null, it.own || it.edited ? h('small', { class: 'badge', text: it.own === 'house' ? '🏠 ' + t('Haus') : it.own ? t('eigener') : t('geändert') }) : null),
                    !it.own || it.own === 'user' || SK.sync.canHouse() ? ui.ibtn('edit', t('Ändern'), () => itemForm(colId, it, draw)) : null,
                    it.own === 'user' || (it.own === 'house' && SK.sync.canHouse()) ? ui.ibtn('trash', t('Löschen'), async () => { if (await ui.confirm(t('Eintrag löschen?'), it.x, t('Löschen'), true)) { SK.db.del(it.id, it.own); draw(); } }) : null);
            }), items.length > 400 ? h('p', { class: 'hint', text: t('Es werden die ersten 400 gezeigt. Die Suche findet alle.') }) : '');
        };
        q.addEventListener('input', SK.debounce(draw, 150));
        const c0 = SK.col(colId, true);
        body.append(
            h('div', { class: 'inline wrapbtns' }, ui.btn('＋ ' + t('Neuer Eintrag'), () => itemForm(colId, null, draw), 'primary'), ui.btn(t('Mehrere einfügen'), () => bulk(colId, draw)),
                ui.btn(t('Als Text speichern'), () => { const c = SK.col(colId); SK.download((c.name || 'sammlung').replace(/[^\wäöüÄÖÜß\- ]+/g, '') + '.txt', '[' + (ownCol ? 'eigene' : colId) + '] ' + c.name + '\n' + c.items.map(toLine).join('\n') + '\n', 'text/plain'); }),
                ui.btn(t('Drucken'), () => SK.print.open(colId))),
            ownCol ? h('div', { class: 'inline wrapbtns' }, ui.btn(t('Umbenennen'), async () => { const r = SK.db.all('c:').find(x => x.key === colId); const v = await ui.prompt(t('Umbenennen'), t('Name'), r.rec.name, { max: 50 }); if (v) { SK.db.put(colId, Object.assign({}, r.rec, { name: v }), r.layer); s.close(); ui.refresh(); } }),
                ui.btn(t('Ganze Übung löschen'), async () => { const r = SK.db.all('c:').find(x => x.key === colId); if (!r || !await ui.confirm(t('Ganze Übung löschen?'), t('„%s“ und alle Einträge darin werden gelöscht.', r.rec.name), t('Löschen'), true)) return; for (const e of SK.db.all('e:')) if (e.rec.c === colId) SK.db.del(e.key, e.layer); SK.db.del(colId, r.layer); s.close(); ui.go('#/'); }, 'danger')) : null,
            q, count, list,
            h('p', { class: 'hint', text: t('Das Häkchen entscheidet, ob ein Eintrag gezogen wird. Ausgeblendetes lässt sich jederzeit zurückholen.') }));
        draw();
        const s = ui.sheet(t('Bearbeiten') + ': ' + (c0 ? c0.name : ''), body, { wide: true, focus: false, onclose: () => { if (SK.ui.dirtyRefresh) SK.ui.dirtyRefresh(); } });
    };

    /** Sammlung zum Bearbeiten aussuchen */
    E.pick = () => {
        const q = h('input', { type: 'search', placeholder: t('Sammlung suchen'), 'aria-label': t('Suchen') });
        const list = h('div', { class: 'elist' });
        const draw = () => {
            const n = SK.norm(q.value);
            const ids = SK.colIds().filter(id => { const c = SK.col(id, true); return c && (!n || SK.norm(c.name + ' ' + id).includes(n)); }).sort((a, b) => SK.colName(a).localeCompare(SK.colName(b), SK.lang));
            list.replaceChildren(...ids.map(id => { const c = SK.col(id, true); return h('button', { class: 'row link', type: 'button', onclick: () => { s.close(); E.open(id); } }, h('span', { class: 'tx' }, h('b', { text: c.name }), h('small', { text: t('%s Einträge', c.items.length) }))); }));
        };
        q.addEventListener('input', SK.debounce(draw, 150));
        draw();
        const s = ui.sheet(t('Inhalte bearbeiten'), h('div', { class: 'editor' }, h('p', { class: 'hint', text: t('%s Sammlungen mit zusammen %s Einträgen.', SK.colIds().length, SK.fmtNum(SK.countItems())) }), q, list), { wide: true });
    };

    /** Eigene Übung anlegen: eine neue Sammlung, die als Kartenübung in ihrer Schublade erscheint */
    E.newCol = drawer => {
        const name = h('input', { type: 'text', maxlength: 50, placeholder: t('Zum Beispiel Fragen der Dienstagsrunde') }), icon = h('input', { type: 'text', maxlength: 4, value: '⭐' });
        let d = SK.DRAWERS[drawer] ? drawer : 'wort', house = false;
        const s = ui.sheet(t('Eigene Übung anlegen'), h('div', { class: 'form' },
            ui.field(t('Name'), name), ui.field(t('Symbol'), icon, t('Ein Emoji von der Tastatur.')),
            h('h3', { text: t('Schublade') }), h('div', { class: 'chips' }, Object.entries(SK.DRAWERS).map(([id, dr]) => { const b = h('button', { class: 'chip' + (id === d ? ' sel' : ''), type: 'button', text: dr.e + ' ' + t(dr.name), onclick: () => { d = id; SK.$$('.chip', b.parentElement).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); } }); return b; })),
            SK.sync.canHouse() ? ui.check(t('Für alle im Haus bereitstellen'), false, v => { house = v; }) : null,
            h('p', { class: 'hint', text: t('Danach kommen die Einträge dazu: Text, auf Wunsch mit Lösung.') })),
            { foot: [ui.btn(t('Abbrechen'), () => s.close()), ui.btn(t('Anlegen'), () => {
                const nm = name.value.trim();
                if (!nm) return SK.toast(t('Der Name fehlt.'));
                const key = 'c:' + SK.uid();
                SK.db.put(key, { name: nm, icon: icon.value.trim() || '⭐', drawer: d }, house ? 'house' : 'user');
                s.close(); ui.refresh(); E.open(key);
            }, 'primary')] });
        name.focus();
    };

    /* ---------- Drucken: baut eine Druckansicht und ruft den Druckdialog des Geräts (dort auch „Als PDF sichern“) ---------- */
    SK.print = {
        open: preset => {
            const ids = SK.colIds().filter(id => { const c = SK.col(id); return c && c.items.length; }).sort((a, b) => SK.colName(a).localeCompare(SK.colName(b), SK.lang));
            const sel = h('select', {}, ids.map(id => h('option', { value: id, text: SK.colName(id), selected: id === preset })));
            let layout = 'liste', sol = 'neben', size = 'gross', max = 40;
            const go = () => {
                const c = SK.col(sel.value);
                let items = c.items;
                if (max && items.length > max) items = SK.sample(items, max);
                const page = h('div', { id: 'print', class: 'print ' + layout + ' ' + size });
                page.append(h('h1', { text: c.name }));
                if (layout === 'karten') page.append(h('div', { class: 'pcards' }, items.map(it => h('div', { class: 'pcard' }, h('b', { text: it.x }), sol !== 'ohne' && it.a ? h('small', { text: it.a }) : null))));
                else {
                    page.append(h('ol', {}, items.map(it => h('li', {}, h('span', { text: it.x }), sol === 'neben' && it.a ? h('em', { text: '  →  ' + it.a }) : null))));
                    if (sol === 'ende' && items.some(it => it.a)) page.append(h('h2', { class: 'pbreak', text: t('Lösungen') }), h('ol', {}, items.map(it => h('li', { text: it.a || '–' }))));
                }
                SK.$$('#print').forEach(e => e.remove());
                document.body.append(page);
                s.close();
                setTimeout(() => { window.print(); }, 150);
            };
            window.addEventListener('afterprint', () => SK.$$('#print').forEach(e => e.remove()), { once: true });
            const s = ui.sheet(t('Drucken'), h('div', { class: 'form' },
                ui.field(t('Sammlung'), sel),
                h('h3', { text: t('Form') }), ui.seg([['liste', t('Liste')], ['karten', t('Karten zum Ausschneiden')]], layout, v => { layout = v; }),
                h('h3', { text: t('Lösungen') }), ui.seg([['neben', t('daneben')], ['ende', t('am Ende')], ['ohne', t('ohne')]], sol, v => { sol = v; }),
                h('h3', { text: t('Schrift') }), ui.seg([['normal', t('normal')], ['gross', t('groß')], ['riesig', t('sehr groß')]], size, v => { size = v; }),
                h('h3', { text: t('Wie viele?') }), ui.seg([[20, '20'], [40, '40'], [100, '100'], [0, t('alle')]], max, v => { max = v; }),
                h('p', { class: 'hint', text: t('Im Druckdialog lässt sich das Blatt auch als PDF speichern.') })),
                { foot: [ui.btn(t('Drucken'), go, 'primary')] });
        },
    };
})();
