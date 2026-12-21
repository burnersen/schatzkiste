/* Schatzkiste – Gesprächsrunden, Lebensbuch und Stundenplan.
   Themenwelt: Zu einem Thema baut die App eine ganze Runde aus allem, was dazu da ist: Einstieg, Erzählfragen, biografische Fragen,
   Aktivierung (Sprichwörter, Rätsel, Lieder, Wissen zum Thema), Sinnesimpuls, Abschluss.
   Beliebiges Thema: Zu jedem eingetippten Wort sucht die App alles Passende und ergänzt es mit Fragen, die mit jedem Wort gehen.
   Inhalte dazu: Sammlung „themen“ (Kennung | Name | Suchwörter), je Thema „thema-<Kennung>“ mit Rollen als Schlagwort
   (#einstieg #bio #sinne #aktiv #schluss, ohne Schlagwort eine Erzählfrage), „universal“ mit %s als Platzhalter. */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, ui = SK.ui;

    const PHASES = [['einstieg', 'Einstieg'], ['frage', 'Erzählen'], ['bio', 'Wie war das bei Ihnen?'], ['aktiv', 'Aktivierung'], ['sinne', 'Mit allen Sinnen'], ['schluss', 'Abschluss']];
    const role = it => ['einstieg', 'bio', 'sinne', 'aktiv', 'schluss'].find(r => it.tags.includes(r)) || 'frage';
    /** Sammlungen, aus denen die Aktivierung zu einem Thema gesucht wird, mit der Überschrift der Karte */
    const ACTIVE = [['sprichwoerter', 'Sprichwort ergänzen'], ['redewendungen', 'Was bedeutet das?'], ['bauernregeln', 'Bauernregel ergänzen'], ['raetsel', 'Rätsel'], ['scherzfragen', 'Scherzfrage'],
        ['quiz', 'Quiz'], ['wahrfalsch', 'Wahr oder falsch?'], ['schaetzen', 'Schätzfrage'], ['lieder', 'Lied: Wie geht es weiter?'], ['gedichte', 'Gedicht: Wie geht es weiter?'], ['frueher-dinge', 'Von früher'],
        ['alte-woerter', 'Altes Wort'], ['vergleiche', 'Vergleich ergänzen'], ['zwillinge', 'Was gehört dazu?'], ['oberbegriffe', 'Was ist der Oberbegriff?'], ['nennt5', 'Nennt fünf …'], ['reime', 'Was reimt sich?'],
        ['bewegung', 'Bewegung'], ['maerchen', 'Welches Märchen?'], ['berufe', 'Welcher Beruf?'], ['kochen', 'Was wird gekocht?'], ['erinnerung', 'Weißt du noch?'], ['zungenbrecher', 'Zungenbrecher']];

    const stems = w => { const n = SK.norm(w); const out = [n]; for (const end of ['en', 'er', 'e', 'n', 's']) if (n.length > 4 && n.endsWith(end)) { out.push(n.slice(0, -end.length)); break; } return out; };
    const matcher = kws => { const k = kws.flatMap(stems).filter(x => x.length >= 3); return it => { const hay = ' ' + SK.norm(it.x + ' ' + it.a); return k.some(w => hay.includes(' ' + w)); }; };

    SK.themes = () => SK.items('themen').map(x => ({ id: x.x, name: x.a, kws: (x.n || '').split(',').map(s => s.trim()).filter(Boolean), kids: x.tags.includes('kinder') }));

    /** Baut die Karten einer Runde. theme: Eintrag aus SK.themes() oder null, word: das Thema als Wort */
    const build = (theme, word) => {
        const kids = SK.aud() === 'kinder';
        const own = theme ? SK.items('thema-' + theme.id) : [];
        const plainName = (theme ? theme.name : word).replace(/^[^\p{L}\p{N}]+/u, '').trim();
        const uni = SK.items(kids ? 'universal-kinder' : 'universal').map(u => Object.assign({}, u, { x: u.x.replace(/%s/g, plainName), a: (u.a || '').replace(/%s/g, plainName) }));
        const by = r => SK.shuffle(own.filter(it => role(it) === r));
        const uby = r => SK.shuffle(uni.filter(it => role(it) === r));
        const take = (r, n, nUni) => { const a = by(r).slice(0, n); return a.concat(uby(r).slice(0, Math.max(nUni, n - a.length))); };
        const cards = [];
        const push = (phase, items, label) => items.forEach(it => cards.push({ q: it.x, a: it.a, n: it.n, label: label || PHASES.find(p => p[0] === phase)[1], phase }));
        push('einstieg', take('einstieg', 2, 1));
        push('frage', take('frage', 7, 2));
        if (!kids) push('bio', take('bio', 5, 2));
        const match = matcher(theme ? theme.kws.concat(theme.kws.length ? [] : [plainName]) : [word]);
        let act = [];
        for (const [col, label] of ACTIVE) for (const it of SK.items(col).filter(match).slice(0, 40)) act.push({ it, label });
        act = SK.shuffle(act);
        const seen = new Set(), chosen = [];
        for (const a of act) { const n = (seen[a.label] = (seen[a.label] || 0) + 1); if (n <= 2) chosen.push(a); if (chosen.length >= 8) break; }
        chosen.forEach(a => cards.push({ q: a.it.x, a: a.it.a, n: a.it.n, label: a.label, phase: 'aktiv' }));
        push('aktiv', by('aktiv').slice(0, 3));
        cards.push({ q: [t('Wörter sammeln von A bis Z'), plainName], label: 'Aktivierung', phase: 'aktiv', n: t('Reihum: zu jedem Buchstaben ein Wort, das zum Thema passt.') });
        push('sinne', take('sinne', 2, 1));
        const wish = SK.pick(SK.items('abschluss'));
        push('schluss', take('schluss', 1, 1).concat(wish ? [wish] : []));
        return cards;
    };

    const chooser = ctx => {
        ctx.main.classList.add('scroll');
        const inp = h('input', { type: 'text', placeholder: t('Zum Beispiel Fahrrad, Kaffee, Omas Küche'), maxlength: 40, 'aria-label': t('Eigenes Thema') });
        const go = () => { const w = inp.value.trim(); if (w) ui.go('#/m/runde/w:' + encodeURIComponent(w)); };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
        const kids = SK.aud() === 'kinder';
        const themes = SK.themes().filter(th => SK.aud() === 'alle' || th.kids === kids || (!kids && !th.kids));
        const saved = SK.db.all('r:');
        ctx.main.append(h('div', { class: 'wrap' },
            h('h2', { text: t('Zu jedem beliebigen Thema') }),
            h('div', { class: 'inline' }, inp, ui.btn(t('Runde starten'), go, 'primary')),
            saved.length ? h('h2', { text: t('Gemerkte Runden') }) : null,
            saved.length ? h('div', { class: 'chips' }, saved.map(s => h('span', { class: 'chip split' }, h('a', { href: '#/m/runde/' + (s.rec.theme ? 't:' + s.rec.theme : 'w:' + encodeURIComponent(s.rec.word)), text: s.rec.name }), h('button', { type: 'button', 'aria-label': t('Entfernen'), text: '×', onclick: () => { SK.db.del(s.key, s.layer); ui.refresh(); } })))) : null,
            h('h2', { text: t('Themenwelten') }),
            h('div', { class: 'grid themes' }, themes.map(th => h('a', { class: 'tile theme', href: '#/m/runde/t:' + th.id, text: th.name })))));
    };

    SK.rundeRender = ctx => {
        if (!ctx.arg) return chooser(ctx);
        const isWord = ctx.arg.startsWith('w:'), key = ctx.arg.slice(2);
        const theme = isWord ? null : SK.themes().find(x => x.id === key);
        if (!isWord && !theme) return chooser(ctx);
        const name = theme ? theme.name : key;
        ctx.title.textContent = name;
        let cards = build(theme, key);
        let i = -1;
        const isSaved = () => SK.db.all('r:').some(s => theme ? s.rec.theme === key : s.rec.word === key);
        const saveBtn = ui.ibtn('plus', t('Runde merken'), () => { if (isSaved()) return SK.toast(t('Diese Runde ist schon gemerkt.')); SK.db.put('r:' + SK.uid(), theme ? { name, theme: key } : { name: key, word: key }, 'user'); SK.toast(t('Gemerkt. Die Runde steht jetzt unter „Gemerkte Runden“.')); });
        ctx.tools.prepend(saveBtn);
        const tips = SK.items('leitung-tipps');
        const mod = Object.assign({}, ctx.mod, { lvl: false, solveLabel: 'Auflösung zeigen', make: () => {
            i++;
            if (i >= cards.length) { i = -1; cards = build(theme, key); return { end: true, q: ['👏 ' + t('Die Runde ist zu Ende.')], n: t('Mit „Weiter“ beginnt eine neue Runde zum selben Thema, mit anderen Fragen.') }; }
            const c = cards[i], tip = SK.set.tips !== false && !c.a && !c.n && tips.length && (c.phase === 'frage' || c.phase === 'bio') && i % 3 === 1 ? SK.pick(tips).x : '';
            return Object.assign({}, c, { count: (i + 1) + ' / ' + cards.length, a: c.a || (tip ? ' ' : ''), n: c.n || tip, solveLabel: c.a ? 'Auflösung zeigen' : 'Tipp für die Leitung' });
        } });
        return SK.cardStage(Object.assign(ctx, { mod }));
    };

    /* ---------- Lebensbuch: Biografie entlang der Lebensphasen ---------- */
    SK.lebenRender = ctx => {
        const phases = SK.items('lebensphasen');
        const ph = phases.find(p => p.x === ctx.arg);
        if (!ph) {
            ctx.main.classList.add('scroll');
            ctx.main.append(h('div', { class: 'wrap' },
                h('p', { class: 'hint', text: t('Fragen ohne Richtig und Falsch, entlang des Lebens. Jede und jeder erzählt, so viel sie oder er mag. Die App speichert nichts über Teilnehmende.') }),
                h('div', { class: 'grid themes' }, phases.map(p => h('a', { class: 'tile theme', href: '#/m/lebensbuch/' + p.x }, p.a, h('small', { text: t('%s Fragen', SK.items(p.x).length) }))))));
            return;
        }
        ctx.title.textContent = ph.a;
        const tips = SK.items('leitung-tipps');
        let n = 0;
        const mod = Object.assign({}, ctx.mod, { lvl: false, src: ph.x, make: () => {
            const items = SK.items(ph.x), d = SK.draw('leben:' + ph.x, items);
            if (!d) return null;
            const pi = SK.pileInfo('leben:' + ph.x, items), tip = SK.set.tips !== false && !d.n && tips.length && n++ % 3 === 1 ? SK.pick(tips).x : '';
            return { q: d.x, a: d.n || tip ? ' ' : '', n: d.n || tip, count: SK.countText(pi), solveLabel: d.n ? 'Nachfragen zum Vertiefen' : 'Tipp für die Leitung' };
        } });
        ctx.tools.prepend(ui.ibtn('edit', t('Inhalte bearbeiten'), () => SK.edit.open(ph.x)));
        return SK.cardStage(Object.assign(ctx, { mod }));
    };

    /* ---------- Stunde planen ---------- */
    const P = SK.plan = { state: null };
    const TEMPLATES = [
        ['Kurze Runde (20 Minuten)', ['kalender', 'sprichwoerter', 'sitzgymnastik', 'lieder']],
        ['Gedächtnistraining (45 Minuten)', ['kalender', 'sprichwoerter', 'wortkette', 'rechnen', 'sitzgymnastik', 'merkliste', 'oberbegriffe', 'woerter3', 'lieder']],
        ['Erzählrunde (45 Minuten)', ['kalender', 'erinnerung', 'runde', 'fingeruebungen', 'frueher-dinge', 'lieder', 'abschluss']],
        ['Mit Demenz (30 Minuten)', ['begruessung', 'kalender', 'sprichwoerter', 'lieder', 'sitzgymnastik', 'zwillinge', 'erinnerung', 'abschluss']],
        ['Mit Kindern (30 Minuten)', ['buchstabe', 'tierkinder', 'bewegung-kinder', 'rechnen', 'paare', 'woerter3', 'pantomime']],
    ];
    const SLOTS = [['runde', 1], ['wort', 2], ['musik', 1], ['zahl', 1], ['merk', 1], ['wissen', 1], ['erz', 1], ['musik', 1]];
    const stepName = id => { const m = SK.mod(id); return m ? m.e + ' ' + t(m.name) : id; };

    P.open = () => {
        const body = h('div', { class: 'form' });
        const draw = () => {
            const plans = SK.db.all('p:');
            body.replaceChildren(
                h('p', { class: 'hint', text: t('Eine Stunde ist eine Reihe von Übungen. Die App führt Schritt für Schritt hindurch.') }),
                plans.map(p => h('div', { class: 'row' }, h('div', { class: 'tx' }, h('b', { text: p.rec.name + (p.layer === 'house' ? ' 🏠' : '') }), h('small', { text: t('%s Schritte', p.rec.steps.length) })),
                    ui.btn(t('Starten'), () => { s.close(); P.run(p.key); }, 'primary'), ui.ibtn('edit', t('Bearbeiten'), () => { s.close(); P.edit(p.key, p.layer); }))),
                ui.btn('＋ ' + t('Neue Stunde zusammenstellen'), () => { s.close(); P.edit(null); }),
                ui.btn('🎲 ' + t('Stunde würfeln'), () => { s.close(); P.edit(null, null, P.random()); }),
                h('h3', { text: t('Vorlagen') }),
                TEMPLATES.map(([name, steps]) => h('div', { class: 'row' }, h('div', { class: 'tx' }, h('b', { text: t(name) }), h('small', { text: steps.filter(SK.mod).map(id => t(SK.mod(id).name)).join(', ') })),
                    ui.btn(t('Starten'), () => { s.close(); P.runSteps(t(name), steps.filter(SK.mod)); }, 'primary'), ui.btn(t('Kopieren'), () => { s.close(); P.edit(null, null, { name: t(name), steps: steps.filter(SK.mod).map(m => ({ m })) }); }))));
        };
        draw();
        const s = ui.sheet(t('Stunde planen'), body, { wide: true });
    };
    /** Eine ausgewogene Stunde vorschlagen: Einstieg, Kopf, Bewegung, Gespräch, Lied */
    P.random = () => {
        const pool = SK.visibleMods().filter(m => !m.noplan), steps = [];
        if (SK.mod('kalender')) steps.push({ m: 'kalender' });
        for (const [d, n] of SLOTS) for (const m of SK.sample(pool.filter(x => x.d === d && x.id !== 'kalender' && !steps.some(s => s.m === x.id)), n)) steps.push({ m: m.id });
        return { name: t('Gewürfelte Stunde'), steps };
    };
    P.edit = (key, layer, preset) => {
        const rec = key ? SK.db.get(key, layer) : preset || { name: '', steps: [] };
        const steps = rec.steps.map(s => Object.assign({}, s));
        const name = h('input', { type: 'text', value: rec.name, maxlength: 60, placeholder: t('Zum Beispiel Dienstagsrunde') });
        const list = h('div', { class: 'steps' });
        const sel = h('select', {}, Object.entries(SK.DRAWERS).map(([d, dr]) => { const ms = SK.visibleMods().filter(m => m.d === d && !m.noplan); return ms.length ? h('optgroup', { label: t(dr.name) }, ms.map(m => h('option', { value: m.id, text: t(m.name) }))) : null; }));
        const draw = () => list.replaceChildren(...steps.map((s, i) => h('div', { class: 'row' }, h('span', { class: 'num', text: i + 1 }), h('div', { class: 'tx' }, h('b', { text: stepName(s.m) })),
            h('button', { class: 'iconbtn', type: 'button', 'aria-label': t('Nach oben'), text: '↑', disabled: i === 0, onclick: () => { [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; draw(); } }),
            h('button', { class: 'iconbtn', type: 'button', 'aria-label': t('Nach unten'), text: '↓', disabled: i === steps.length - 1, onclick: () => { [steps[i + 1], steps[i]] = [steps[i], steps[i + 1]]; draw(); } }),
            ui.ibtn('trash', t('Entfernen'), () => { steps.splice(i, 1); draw(); }))), steps.length ? '' : h('p', { class: 'hint', text: t('Noch keine Schritte.') }));
        draw();
        let toHouse = layer === 'house';
        const save = run => {
            if (!steps.length) return SK.toast(t('Die Stunde braucht mindestens einen Schritt.'));
            const k = key || 'p:' + SK.uid(), l = toHouse ? 'house' : 'user';
            if (key && l !== layer) SK.db.del(key, layer);
            SK.db.put(k, { name: name.value.trim() || t('Meine Stunde'), steps }, l);
            s.close();
            if (run) P.run(k); else ui.refresh();
        };
        const s = ui.sheet(key ? t('Stunde bearbeiten') : t('Neue Stunde'), h('div', { class: 'form' },
            ui.field(t('Name'), name), h('h3', { text: t('Schritte') }), list,
            h('div', { class: 'inline' }, sel, ui.btn('＋ ' + t('Hinzufügen'), () => { steps.push({ m: sel.value }); draw(); })),
            SK.sync.canHouse() ? ui.check(t('Für alle im Haus bereitstellen'), toHouse, v => { toHouse = v; }) : null,
            key ? ui.btn(t('Stunde löschen'), async () => { if (await ui.confirm(t('Stunde löschen?'), rec.name, t('Löschen'), true)) { SK.db.del(key, layer); s.close(); ui.refresh(); } }, 'danger') : null),
            { wide: true, foot: [ui.btn(t('Speichern'), () => save(false)), ui.btn(t('Speichern und starten'), () => save(true), 'primary')] });
    };
    P.run = key => { const p = SK.db.get(key); if (p) P.runSteps(p.name, p.steps.map(s => s.m).filter(SK.mod)); };
    P.runSteps = (name, steps) => { if (!steps.length) return; P.state = { name, steps, i: 0 }; ui.go('#/m/' + steps[0]); };
    P.goto = i => { const st = P.state; if (!st) return; if (i >= st.steps.length || i < 0) { P.state = null; SK.toast(t('Die Stunde ist zu Ende. Schön war es!'), 4000); return ui.go('#/'); } st.i = i; ui.go('#/m/' + st.steps[i]); };
    /** Leiste unter der Übung, solange eine Stunde läuft */
    P.strip = mod => {
        const st = P.state;
        if (!st) return null;
        if (st.steps[st.i] !== mod.id) { P.state = null; return null; }   // woanders hingegangen: die Stunde ist damit beendet
        const last = st.i === st.steps.length - 1;
        return h('div', { class: 'planstrip' },
            h('button', { class: 'btn', type: 'button', disabled: st.i === 0, 'aria-label': t('Schritt zurück'), onclick: () => P.goto(st.i - 1) }, ui.icon('prev')),
            h('div', { class: 'tx' }, h('b', { text: st.name + ' · ' + t('Schritt %s von %s', st.i + 1, st.steps.length) }), h('small', { text: last ? t('Das ist der letzte Schritt.') : t('Danach: %s', stepName(st.steps[st.i + 1])) })),
            h('button', { class: 'btn', type: 'button', text: t('Beenden'), onclick: () => { P.state = null; ui.go('#/'); } }),
            h('button', { class: 'btn primary', type: 'button', onclick: () => P.goto(st.i + 1) }, last ? t('Fertig') : t('Nächster Schritt'), ui.icon('next')));
    };
})();
