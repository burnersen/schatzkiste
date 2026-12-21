/* Schatzkiste – Werkzeuge und Übungen mit eigener Bedienung: Würfel, Timer, Punktetafel, Wer ist dran?, Gruppen, Bingo, Glücksrad,
   Atmen, Kalenderblatt, Paare finden, 3 Wörter Geschichte, ABC-Runde, Stadt, Land, Fluss, Buchstabe ziehen. Jede Funktion baut sich in den Rahmen (ctx.main, ctx.bar). */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, ui = SK.ui, T = SK.tools = {};
    const big = (label, f, cls) => h('button', { class: 'btn big grow ' + (cls || ''), type: 'button', text: label, onclick: f });
    /** Neu einpassen, wenn sich Fenster, Schrift oder Vollbild ändern */
    const onSize = (ctx, f) => { const d = SK.debounce(f, 120); ctx.on(window, 'resize', d); ctx.on(window, 'sk-look', d); if (document.fonts && document.fonts.ready) document.fonts.ready.then(f); };
    const keys = (ctx, f) => ctx.on(document, 'keydown', e => { if (SK.$('#layer').childElementCount || e.target.matches('input, textarea, select')) return; if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); f(); } else if (e.key === 'f' || e.key === 'F') ui.present(!ui.presenting()); else if (e.key === 'Escape') { if (ui.presenting()) ui.present(false); else ui.back(); } });

    /* ---------- Würfel ---------- */
    const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8], 8: [0, 1, 2, 3, 5, 6, 7, 8], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
    T.wuerfel = ctx => {
        const n = ctx.opt('n', 1), sides = ctx.opt('sides', 6), face = ctx.opt('face', 'augen');
        const box = h('div', { class: 'dice' }), sum = h('div', { class: 'dice-sum' });
        ctx.main.append(box, sum);
        let busy = false;
        const die = v => sides <= 9 && face === 'augen' ? h('div', { class: 'die' }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[v].includes(i) ? 'on' : '' }))) : h('div', { class: 'die num', text: v });
        const size = () => { const b = ui.grid(n, box.clientWidth, box.clientHeight, 1, 14); box.style.setProperty('--size', Math.floor(b.size) + 'px'); box.style.setProperty('--n', b.cols); };
        const show = vals => { box.replaceChildren(...vals.map(die)); };
        const roll = () => {
            if (busy) return;
            busy = true; sum.textContent = '';
            let i = 0;
            const tick = setInterval(() => {
                const vals = Array.from({ length: n }, () => SK.between(1, sides));
                show(vals);
                if (++i >= 9) {
                    clearInterval(tick); busy = false;
                    const s = vals.reduce((a, b) => a + b, 0);
                    if (n > 1) sum.textContent = t('Zusammen: %s', s);
                    SK.say(vals.join(', ')); SK.speak(n > 1 ? vals.join(', ') + '. ' + t('Zusammen: %s', s) : String(vals[0]));
                }
            }, 70);
        };
        ctx.bar.append(big('🎲 ' + t('Würfeln'), roll, 'primary'));
        ctx.main.addEventListener('click', roll);
        keys(ctx, roll);
        show(Array.from({ length: n }, () => SK.between(1, sides)));
        size(); onSize(ctx, size);
    };

    /* ---------- Timer und Sanduhr ---------- */
    T.timer = ctx => {
        let total = ctx.opt('sec', 60), left = total, run = 0, endAt = 0;
        const disp = h('div', { class: 'fit timer-num' }), ring = h('div', { class: 'sand wide' }, h('i', {}));
        const pane = h('div', { class: 'pane q' }, disp);
        ctx.main.append(pane, ring);
        const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
        const paint = () => { disp.textContent = fmt(Math.ceil(left)); ring.firstChild.style.width = (total ? left / total * 100 : 0) + '%'; ui.fit(disp); startBtn.textContent = run ? t('Pause') : left <= 0 ? t('Noch einmal') : t('Start'); };
        const stop = () => { clearInterval(run); run = 0; };
        const toggle = () => {
            if (run) { stop(); paint(); return; }
            if (left <= 0) left = total;
            endAt = Date.now() + left * 1000;
            run = setInterval(() => { left = Math.max(0, (endAt - Date.now()) / 1000); if (left <= 0) { stop(); SK.gong(); setTimeout(SK.gong, 900); } paint(); }, 200);
            paint();
        };
        const setT = s => { stop(); total = left = s; SK.opt(ctx.mod.id, 'sec', undefined, s); paint(); };
        const startBtn = big('', toggle, 'primary');
        const chips = h('div', { class: 'chips center' }, [30, 60, 120, 180, 300, 600, 900].map(s => h('button', { class: 'chip', type: 'button', text: s < 60 ? s + ' s' : (s / 60) + ' min', onclick: () => setT(s) })),
            h('button', { class: 'chip', type: 'button', text: t('Andere Zeit'), onclick: async () => { const v = await ui.prompt(t('Andere Zeit'), t('Minuten'), '', { yes: t('Übernehmen') }); const m = parseFloat(String(v || '').replace(',', '.')); if (m > 0 && m <= 180) setT(Math.round(m * 60)); } }));
        ctx.main.append(chips);
        ctx.bar.append(big(t('Zurücksetzen'), () => setT(total)), startBtn);
        keys(ctx, toggle);
        onSize(ctx, paint);
        paint();
        return () => { stop(); };
    };

    /* ---------- Punktetafel ---------- */
    T.punkte = ctx => {
        let teams = SK.ls.get('score', [{ n: t('Gruppe 1'), p: 0 }, { n: t('Gruppe 2'), p: 0 }]);
        const box = h('div', { class: 'score' });
        ctx.main.append(box);
        const save = () => SK.ls.set('score', teams);
        const draw = () => {
            box.replaceChildren(...teams.map((tm, i) => h('div', { class: 'team' },
                h('button', { class: 'team-name', type: 'button', text: tm.n, onclick: async () => { const v = await ui.prompt(t('Name'), t('Name der Gruppe'), tm.n, { max: 30 }); if (v) { tm.n = v; save(); draw(); } } }),
                h('div', { class: 'team-p', text: tm.p, style: { '--d': Math.max(1.3, String(tm.p).length) } }),
                h('div', { class: 'team-btns' }, h('button', { class: 'btn big', type: 'button', text: '−', 'aria-label': t('Punkt abziehen'), onclick: () => { tm.p--; save(); draw(); } }), h('button', { class: 'btn big primary', type: 'button', text: '+', 'aria-label': t('Punkt geben'), onclick: () => { tm.p++; save(); draw(); } })),
                teams.length > 1 ? h('button', { class: 'linkbtn', type: 'button', text: t('Entfernen'), onclick: () => { teams.splice(i, 1); save(); draw(); } }) : null)));
            size();
        };
        const size = () => { box.style.setProperty('--c', ui.grid(teams.length, box.clientWidth, box.clientHeight, 1.15, 10).cols); };
        onSize(ctx, size);
        ctx.bar.append(big(t('Alle auf null'), async () => { if (await ui.confirm(t('Alle auf null?'), t('Die Punkte aller Gruppen werden gelöscht.'))) { teams.forEach(x => { x.p = 0; }); save(); draw(); } }),
            big('＋ ' + t('Gruppe'), () => { if (teams.length < 8) { teams.push({ n: t('Gruppe %s', teams.length + 1), p: 0 }); save(); draw(); } }));
        draw();
    };

    /* ---------- Namen: Wer ist dran?, Gruppen einteilen ---------- */
    const nameLists = () => SK.db.all('n:', 'user');
    const namesOf = () => { const id = SK.ls.get('names', ''); const l = nameLists(); return l.find(x => x.key === id) || l[0] || null; };
    const editNames = done => {
        const cur = namesOf();
        const name = h('input', { type: 'text', value: cur ? cur.rec.name : t('Meine Runde'), maxlength: 40 });
        const ta = h('textarea', { rows: 10, value: cur ? cur.rec.names.join('\n') : '', placeholder: t('Ein Name pro Zeile') });
        const lists = nameLists();
        const s = ui.sheet(t('Namen'), h('div', { class: 'form' },
            lists.length > 1 ? h('div', { class: 'chips' }, lists.map(l => h('button', { class: 'chip' + (cur && l.key === cur.key ? ' sel' : ''), type: 'button', text: l.rec.name, onclick: () => { SK.ls.set('names', l.key); s.close(); editNames(done); } }))) : null,
            ui.field(t('Name der Liste'), name), ui.field(t('Teilnehmende'), ta, t('Nur Vornamen. Die Namen bleiben auf diesem Gerät und im eigenen Konto.')),
            cur ? ui.btn(t('Weitere Liste anlegen'), () => { const k = 'n:' + SK.uid(); SK.db.put(k, { name: t('Neue Runde'), names: [] }); SK.ls.set('names', k); s.close(); editNames(done); }) : null,
            cur && lists.length > 1 ? ui.btn(t('Diese Liste löschen'), () => { SK.db.del(cur.key); SK.ls.del('names'); s.close(); done(); }, 'danger') : null),
            { foot: [ui.btn(t('Speichern'), () => { const k = cur ? cur.key : 'n:' + SK.uid(); SK.db.put(k, { name: name.value.trim() || t('Meine Runde'), names: [...new Set(ta.value.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 200) }); SK.ls.set('names', k); s.close(); done(); }, 'primary')] });
    };
    T.werdran = ctx => {
        const pane = h('div', { class: 'pane q' }), sub = h('div', { class: 'stage-sub' });
        ctx.main.append(pane, sub);
        const end = ui.endCard(ctx, () => next());
        const next = () => {
            if (end.go()) return;
            const l = namesOf();
            if (!l || !l.rec.names.length) { pane.replaceChildren(h('div', { class: 'fit', text: t('Noch keine Namen.') })); ui.fit(pane.firstChild, 120); return; }
            const items = l.rec.names.map(n => ({ id: n, x: n })), { it, ended } = SK.drawAsk(() => SK.draw('names:' + l.key, items)), pi = SK.pileInfo('names:' + l.key, items);
            if (ended) return end.show([t('Alle waren einmal dran.')], t('Mit „Wer ist dran?“ beginnt eine neue Runde.'));
            const el = h('div', { class: 'fit', text: it.x });
            pane.replaceChildren(el); ui.fit(el);
            sub.textContent = l.rec.name + ' · ' + pi.seen + ' / ' + pi.total;
            SK.speak(it.x);
        };
        ctx.tools.prepend(ui.ibtn('edit', t('Namen bearbeiten'), () => editNames(next)));
        ctx.bar.append(big(t('Namen'), () => editNames(next)), big(t('Wer ist dran?'), next, 'primary'));
        ctx.main.addEventListener('click', next);
        keys(ctx, next);
        next();
    };
    T.gruppen = ctx => {
        const box = h('div', { class: 'groups' });
        ctx.main.append(box);
        const make = () => {
            const l = namesOf(), n = ctx.opt('n', 2);
            if (!l || l.rec.names.length < 2) { box.replaceChildren(h('p', { class: 'empty', text: t('Zum Einteilen braucht es mindestens zwei Namen.') })); box.style.fontSize = ''; return; }
            const mix = SK.shuffle(l.rec.names), gs = Array.from({ length: Math.min(n, mix.length) }, () => []);
            mix.forEach((nm, i) => gs[i % gs.length].push(nm));
            box.replaceChildren(...gs.map((g, i) => h('div', { class: 'group' }, h('h2', { text: t('Gruppe %s', i + 1) }), h('ul', {}, g.map(nm => h('li', { text: nm }))))));
            size();
        };
        /* Spaltenzahl und Schrift so wählen, dass alle Gruppen möglichst groß auf den Bildschirm passen */
        const size = () => {
            const n = box.children.length;
            if (!n || !box.firstChild.classList.contains('group')) return;
            const min = ui.readable();
            let best = 0, bestC = 1;
            for (let c = 1; c <= n; c++) {
                box.style.setProperty('--c', c);
                let lo = min * .8, hi = 260;
                for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; box.style.fontSize = mid + 'px'; if (box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1) lo = mid; else hi = mid; }
                if (lo > best) { best = lo; bestC = c; }
            }
            box.style.setProperty('--c', bestC); box.style.fontSize = Math.floor(Math.max(best, min)) + 'px';
        };
        onSize(ctx, size);
        ctx.bar.append(big(t('Namen'), () => editNames(make)), big(t('Neu einteilen'), make, 'primary'));
        keys(ctx, make);
        make();
    };

    /* ---------- Bingo: Zahlen ziehen ohne Zurücklegen, mit Tafel ---------- */
    T.bingo = ctx => {
        const max = ctx.opt('max', 75);
        let drawn = SK.ls.get('bingo' + max, []);
        const ball = h('div', { class: 'fit' }), pane = h('div', { class: 'pane q bingo-ball' }, ball), board = h('div', { class: 'bingo-board' });
        ctx.main.append(pane, board);
        const letter = n => max === 75 ? 'BINGO'[Math.floor((n - 1) / 15)] + ' ' : '';
        const paint = () => {
            const last = drawn[drawn.length - 1];
            ball.textContent = last ? letter(last) + last : t('Bereit');
            /* quer: Kugel links, Tafel rechts. Hoch: Kugel oben, Tafel darunter, bei B I N G O stehen die fünf Buchstaben dann als Spalten. */
            const m = ctx.main, wide = m.clientWidth > m.clientHeight * 1.25;
            m.classList.toggle('side', wide);
            board.replaceChildren(...Array.from({ length: max }, (_, i) => h('span', { class: drawn.includes(i + 1) ? (i + 1 === last ? 'on last' : 'on') : '', text: i + 1 })));
            /* Felder möglichst groß: das Raster, das die Fläche am besten füllt. Bei B I N G O bleiben die fünf Buchstaben als Zeilen oder Spalten zusammen, wenn das kaum Platz kostet. */
            const BW = board.clientWidth, BH = board.clientHeight, cell = c => Math.min(BW / c / 1.5, BH / Math.ceil(max / c));
            let cols = ui.grid(max, BW, BH, 1.5).cols, down = false;
            if (max === 75) { const c = cell(15) >= cell(5) ? 15 : 5; if (cell(c) >= cell(cols) * .8) { cols = c; down = c === 5; } }
            else if (cell(10) >= cell(cols) * .8) cols = 10;
            const rows = Math.ceil(max / cols);
            board.classList.toggle('down', down);
            board.style.setProperty('--n', cols); board.style.setProperty('--r', rows);
            board.style.fontSize = Math.floor(Math.min(board.clientHeight / rows * .6, board.clientWidth / cols * .44)) + 'px';
            ui.fit(ball);
            ctx.info.textContent = t('%s von %s gezogen', drawn.length, max);
        };
        const end = ui.endCard(ctx, () => {});
        const next = () => {
            if (end.go()) return;
            const left = Array.from({ length: max }, (_, i) => i + 1).filter(n => !drawn.includes(n));
            if (!left.length) return end.show(['🎉 ' + t('Alle %s Zahlen sind gezogen.', max)], t('Unter „Neue Runde“ geht es von vorn los.'));
            const n = SK.pick(left);
            drawn.push(n); SK.ls.set('bingo' + max, drawn); paint();
            SK.speak(letter(n) + n);
        };
        ctx.bar.append(big(t('Neue Runde'), async () => { if (!drawn.length || await ui.confirm(t('Neue Runde?'), t('Alle gezogenen Zahlen werden gelöscht.'))) { end.hide(); drawn = []; SK.ls.set('bingo' + max, drawn); paint(); } }), big(t('Zahl ziehen'), next, 'primary'));
        pane.addEventListener('click', next);
        keys(ctx, next);
        ctx.main.classList.add('bingo');
        onSize(ctx, paint);
        paint();
    };

    /* ---------- Glücksrad: dreht über eine beliebige Sammlung oder eigene Einträge ---------- */
    T.rad = ctx => {
        const NS = 'http://www.w3.org/2000/svg';
        const res = h('div', { class: 'fit' }), pane = h('div', { class: 'pane a wheel-res' }, res), holder = h('div', { class: 'wheel-box tap-own' });
        ctx.main.append(holder, pane);
        ctx.main.classList.add('wheel');
        let entries = [], angle = 0, busy = false, svg = null;
        const load = () => {
            const own = SK.ls.get('rad', null);
            entries = (own && own.length >= 2 ? own : [t('Ja'), t('Nein'), t('Noch einmal'), t('Der Nachbar'), t('Alle zusammen'), t('Aussetzen')]).slice(0, 24);
        };
        const build = () => {
            const n = entries.length, C = SK.color;
            svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-105 -105 210 210'); svg.setAttribute('class', 'wheel-svg');
            const g = document.createElementNS(NS, 'g'); svg.append(g);
            entries.forEach((e, i) => {
                const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, fill = C.hsl2hex([i * 360 / n, 62, 46]);
                const p = document.createElementNS(NS, 'path');
                p.setAttribute('d', `M0 0 L${100 * Math.sin(a0)} ${-100 * Math.cos(a0)} A100 100 0 0 1 ${100 * Math.sin(a1)} ${-100 * Math.cos(a1)} Z`);
                p.setAttribute('fill', fill); g.append(p);
                const tx = document.createElementNS(NS, 'text'), mid = (a0 + a1) / 2 * 180 / Math.PI;
                tx.setAttribute('transform', `rotate(${mid - 90}) translate(96 0)`); tx.setAttribute('text-anchor', 'end'); tx.setAttribute('dominant-baseline', 'central');
                tx.setAttribute('fill', C.readableOn('#ffffff', [fill], 4.5)); tx.setAttribute('font-size', Math.max(5, Math.min(11, 150 / Math.max(e.length, 8), 300 / n)));
                tx.textContent = e.length > 22 ? e.slice(0, 21) + '…' : e; g.append(tx);
            });
            const ptr = document.createElementNS(NS, 'path'); ptr.setAttribute('d', 'M-8 -105 L8 -105 L0 -88 Z'); ptr.setAttribute('class', 'wheel-ptr'); svg.append(ptr);
            holder.replaceChildren(svg);
            svg.firstChild.style.transform = `rotate(${angle}deg)`;
        };
        const spin = () => {
            if (busy || entries.length < 2) return;
            busy = true; res.textContent = '';
            const n = entries.length, i = SK.rnd(n), seg = 360 / n;
            const target = 360 - (i + .5) * seg + (SK.rnd(Math.round(seg * .6)) - seg * .3);
            angle = angle - (angle % 360) + 360 * 5 + target;
            svg.firstChild.style.transform = `rotate(${angle}deg)`;
            setTimeout(() => { busy = false; res.textContent = entries[i]; ui.fit(res); SK.speak(entries[i]); }, 4100);
        };
        const edit = async () => {
            const v = await ui.prompt(t('Einträge im Rad'), t('Ein Eintrag pro Zeile, 2 bis 24'), entries.join('\n'), { multi: true });
            if (v == null) return;
            const l = [...new Set(v.split('\n').map(x => x.trim()).filter(Boolean))];
            if (l.length < 2) return SK.toast(t('Das Rad braucht mindestens zwei Einträge.'));
            SK.ls.set('rad', l); load(); build();
        };
        const fromList = () => {
            const ids = SK.colIds().filter(id => { const c = SK.col(id); return c && c.items.length >= 2; });
            const sel = h('select', {}, ids.map(id => h('option', { value: id, text: SK.colName(id) })));
            const s = ui.sheet(t('Rad aus einer Sammlung füllen'), ui.field(t('Sammlung'), sel, t('Es kommen 12 zufällige Einträge ins Rad.')), { foot: [ui.btn(t('Füllen'), () => { SK.ls.set('rad', SK.sample(SK.col(sel.value).items, 12).map(x => x.x)); s.close(); load(); build(); }, 'primary')] });
        };
        ctx.tools.prepend(ui.ibtn('edit', t('Einträge im Rad'), edit));
        ctx.bar.append(big(t('Einträge'), edit), big(t('Aus Sammlung'), fromList), big(t('Drehen'), spin, 'primary'));
        holder.addEventListener('click', spin);
        keys(ctx, spin);
        load(); build();
        res.textContent = t('Antippen zum Drehen'); ui.fit(res, 90, { tight: true });
        onSize(ctx, () => ui.fit(res, busy || res.textContent === t('Antippen zum Drehen') ? 90 : 0));
    };

    /* ---------- Atmen ---------- */
    T.atmen = ctx => {
        const circle = h('div', { class: 'breath' }), word = h('div', { class: 'breath-word' });
        ctx.main.append(h('div', { class: 'breath-box' }, circle), word);
        const inS = ctx.opt('in', 4), outS = ctx.opt('out', 6);
        let run = true, timer = 0;
        const cycle = () => {
            if (!run) return;
            circle.style.transitionDuration = inS + 's'; circle.classList.add('in'); word.textContent = t('Einatmen');
            timer = setTimeout(() => {
                if (!run) return;
                circle.style.transitionDuration = outS + 's'; circle.classList.remove('in'); word.textContent = t('Ausatmen');
                timer = setTimeout(cycle, outS * 1000);
            }, inS * 1000);
        };
        setTimeout(cycle, 300);
        ctx.bar.append(big(t('Fertig'), () => ui.back(), 'primary'));
        return () => { run = false; clearTimeout(timer); };
    };

    /* ---------- Kalenderblatt: Was ist heute? ---------- */
    T.kalender = ctx => {
        const d = new Date(), loc = SK.loc('_locale'), m = d.getMonth();
        const season = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][m], sName = [t('Frühling'), t('Sommer'), t('Herbst'), t('Winter')][season], sEmo = ['🌷', '☀️', '🍂', '❄️'][season];
        const start = new Date(d.getFullYear(), 0, 1), day = Math.floor((d - start) / 864e5) + 1;
        const monthTag = 'm' + (m + 1);
        const rule = SK.pick(SK.items('bauernregeln', { tag: monthTag }).concat([]) ) || null;
        const impuls = SK.pick(SK.items('kalender-impulse', { tag: monthTag })) || SK.pick(SK.items('kalender-impulse'));
        const cards = [
            { q: [t('Heute ist'), d.toLocaleDateString(loc, { weekday: 'long' })], label: 'Welcher Wochentag ist heute?' },
            { q: [d.toLocaleDateString(loc, { day: 'numeric', month: 'long' }), String(d.getFullYear())], label: 'Das Datum' },
            { q: [sEmo, sName], label: 'Die Jahreszeit', n: t('Es ist der %s. Tag des Jahres.', day) },
            rule ? { q: rule.x, a: rule.a, n: rule.n, label: 'Bauernregel des Monats' } : null,
            impuls ? { q: impuls.x, label: 'Impuls für die Runde' } : null,
        ].filter(Boolean);
        let i = -1;
        return SK.cardStage(Object.assign(ctx, { mod: Object.assign({}, ctx.mod, { lvl: false, make: () => {
            i++;
            if (i >= cards.length) { i = -1; return { end: true, q: ['📅 ' + t('Das war das Kalenderblatt.')], n: t('Mit „Weiter“ beginnt es wieder beim Wochentag.') }; }
            return Object.assign({ count: (i + 1) + ' / ' + cards.length }, cards[i]);
        } }) }));
    };

    /* ---------- Paare finden ---------- */
    T.paare = ctx => {
        const pairsN = ctx.opt('n', SK.aud() === 'senioren' || SK.aud() === 'alle' ? 8 : 6), kind = ctx.opt('kind', 'bild');
        const box = h('div', { class: 'memo' });
        ctx.main.append(box);
        let open = [], found = 0, moves = 0, lock = false;
        const end = ui.endCard(ctx, () => start());
        const start = () => {
            end.hide();
            let pairs;
            if (kind === 'wort') pairs = SK.sample(SK.items('zwillinge').filter(x => x.a && x.a.length < 14 && x.x.length < 22), pairsN).map(p => [p.x.replace(/\s*(\.\.\.|…)\s*$/, ''), p.a]);
            else pairs = SK.sample(SK.items('symbole'), pairsN).map(s => [s.x, kind === 'bildwort' ? s.a : s.x]);
            const cards = SK.shuffle(pairs.flatMap((p, i) => [{ k: i, v: p[0] }, { k: i, v: p[1] }]));
            open = []; found = 0; moves = 0; lock = false;
            box.replaceChildren(...cards.map((c, idx) => {
                const word = kind !== 'bild' && c.v.length > 3;
                const b = h('button', { class: 'memo-card' + (word ? ' word' : ' emo'), type: 'button', 'aria-label': t('Karte %s', idx + 1) }, h('span', { class: word ? 'fit' : '', text: c.v }));
                b.addEventListener('click', () => flip(b, c));
                return b;
            }));
            info(); size();
        };
        const size = () => {
            const n = box.children.length;
            if (!n) return;
            box.style.setProperty('--n', ui.grid(n, box.clientWidth, box.clientHeight, kind === 'bild' ? .9 : 1.5, 8, true).cols);
            SK.$$('.fit', box).forEach(el => ui.fit(el, 160, { tight: true }));
        };
        onSize(ctx, size);
        const info = () => { ctx.info.textContent = t('%s von %s Paaren', found, pairsN) + (SK.aud() === 'demenz' ? '' : ' · ' + t('%s Züge', moves)); };
        const flip = (b, c) => {
            if (lock || b.classList.contains('up')) return;
            b.classList.add('up'); open.push([b, c]);
            if (open.length < 2) return;
            moves++;
            const [[b1, c1], [b2, c2]] = open;
            if (c1.k === c2.k) { b1.classList.add('done'); b2.classList.add('done'); open = []; found++; if (found === pairsN) { SK.gong(); setTimeout(() => { if (found === pairsN) end.show(['🎉 ' + t('Geschafft!'), t('Alle Paare gefunden.')], t('Antippen mischt neu.')); }, 1800); } }
            else { lock = true; setTimeout(() => { b1.classList.remove('up'); b2.classList.remove('up'); open = []; lock = false; }, SK.aud() === 'demenz' ? 2600 : 1500); }
            info();
        };
        ctx.bar.append(big(t('Alle kurz aufdecken'), () => { box.classList.add('peek'); setTimeout(() => box.classList.remove('peek'), 3000); }), big(t('Neu mischen'), start, 'primary'));
        start();
    };

    /* ---------- 3 Wörter Geschichte ---------- */
    T.woerter3 = ctx => {
        const n = ctx.opt('n', 3);
        const src = () => SK.aud() === 'kinder' ? [['wer-kinder'], ['wo-kinder'], ['woerter-dinge']] : [['wer'], ['wo'], ['woerter-dinge', 'woerter-natur']];
        let wordsNow = SK.ls.get('w3', []).slice(0, n);
        const box = h('div', { class: 'w3' });
        ctx.main.append(box);
        let over = false;   // ein Topf (Personen, Orte oder Dinge) war leer und wurde neu gemischt
        const end = ui.endCard(ctx, () => paint());
        const told = () => { if (over) { over = false; end.show([t('Einmal ganz durch!'), t('Ein Teil der Wörter war schon komplett dran.')], t('Ab jetzt können bekannte Wörter wiederkommen. Antippen zeigt die neuen Wörter.')); } };
        const drawOne = i => { const s = src(), ids = n <= 3 ? s[i % 3] : s[Math.min(i, 2) === 2 ? 2 : i]; const r = SK.drawAsk(() => SK.draw('w3-' + ids.join(), SK.items(ids))); if (r.ended) over = true; return r.it ? r.it.x : r.ended ? drawOne(i) : '?'; };
        const paint = () => {
            box.replaceChildren(...wordsNow.map((w, i) => { const el = h('div', { class: 'fit', text: w }); const cell = h('button', { class: 'w3-cell', type: 'button', title: t('Nur dieses Wort neu ziehen'), onclick: () => { wordsNow[i] = drawOne(i); save(); paint(); told(); } }, el); return cell; }));
            /* nebeneinander, untereinander oder in zwei Reihen: Es gewinnt die Aufteilung, in der das kleinste Wort am größten wird */
            const els = SK.$$('.fit', box), k = wordsNow.length;
            const lay = c => { box.style.setProperty('--c', c); els.forEach(el => ui.fit(el, 0, { tight: true })); return Math.min(...els.map(el => parseFloat(el.style.fontSize))); };
            let best = 0, bestC = 1;
            for (const c of [...new Set([1, k, k > 3 ? 2 : 1])]) { const v = lay(c); if (v > best * 1.05) { best = v; bestC = c; } }
            lay(bestC);
            SK.ls.set('w3', wordsNow);
        };
        const save = () => SK.ls.set('w3', wordsNow);
        const all = () => { if (end.go()) return; wordsNow = Array.from({ length: n }, (_, i) => drawOne(i)); paint(); if (over) told(); else SK.speak(wordsNow.join(', ')); };
        const own = async () => {
            const v = await ui.prompt(t('Eigene Wörter'), t('Wörter mit Komma oder in neuen Zeilen'), wordsNow.join(', '), { multi: true, yes: t('Zeigen') });
            if (v == null) return;
            const l = v.split(/[,\n]/).map(x => x.trim()).filter(Boolean).slice(0, 6);
            if (l.length) { wordsNow = l; paint(); }
        };
        ctx.bar.append(big('✏️ ' + t('Eigene Wörter'), own), big('🎲 ' + t('Neue Wörter'), all, 'primary'));
        ctx.info.textContent = t('Erfindet zusammen eine Geschichte, in der alle Wörter vorkommen. Antippen zieht ein einzelnes Wort neu.');
        keys(ctx, all);
        onSize(ctx, paint);
        if (wordsNow.length === n) paint(); else all();
    };

    /* ---------- Buchstaben: ABC-Runde, Stadt, Land, Fluss, Buchstabe ziehen ---------- */
    /** Leiste mit allen Buchstaben. Zeigt, welche schon dran waren und welcher gerade gilt, Antippen wählt einen aus. */
    const letterStrip = (ctx, letters, onpick) => {
        const btn = {}, box = h('div', { class: 'abc-strip tap-own', role: 'group', 'aria-label': t('Alle Buchstaben') });
        for (const c of letters) box.append(btn[c] = h('button', { type: 'button', text: c, onclick: e => { e.stopPropagation(); onpick(c); } }));
        const size = () => { const n = letters.length, w = box.clientWidth / n; box.style.setProperty('--n', w >= 34 ? n : w >= 17 ? Math.ceil(n / 2) : Math.ceil(n / 3)); };
        return { box, size, mark: (done, cur) => { for (const c of letters) { btn[c].classList.toggle('done', done.has(c) && c !== cur); btn[c].classList.toggle('cur', c === cur); btn[c].setAttribute('aria-pressed', String(c === cur)); } } };
    };
    const lettersOf = ctx => [...SK.loc(ctx.opt('qxy', false) ? '_alphabetFull' : '_alphabet')];
    const paneOf = (cls, label) => { const fit = h('div', { class: 'fit' }), pane = h('div', { class: 'pane ' + cls }, label ? h('div', { class: 'pane-head', text: label }) : null, fit); return { pane, fit }; };
    const stageKeys = (ctx, next, prev) => ctx.on(document, 'keydown', e => {
        if (SK.$('#layer').childElementCount || e.target.matches('input, textarea, select')) return;
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
        else if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && prev) { e.preventDefault(); prev(); }
        else if (e.key === 'f' || e.key === 'F') ui.present(!ui.presenting());
        else if (e.key === 'Escape') { if (ui.presenting()) ui.present(false); else ui.back(); }
    });

    /** ABC-Runde: Das Thema bleibt stehen, darunter läuft der Buchstabe von A bis Z (oder gemischt). */
    T.abc = ctx => {
        const letters = lettersOf(ctx), random = ctx.opt('order', 'abc') === 'zufall';
        const th = paneOf('q abc-theme', t('Thema')), le = paneOf('a abc-letter');
        const strip = letterStrip(ctx, letters, c => { end.hide(); if (cur) done.add(cur); done.delete(c); cur = c; hist.push(c); paint(true); });
        const split = h('div', { class: 'split' }, th.pane, le.pane);
        ctx.main.append(split, strip.box);
        let theme = null, seq = [], cur = '', done = new Set(), hist = [], count = '';
        const layout = () => {
            split.classList.toggle('side', split.clientWidth > split.clientHeight * 1.25);
            strip.size();
            ui.fit(th.fit); ui.fit(le.fit);
        };
        const paint = say => {
            th.fit.textContent = theme ? theme.x : t('Hier ist noch nichts drin. Über den Stift oben kommen eigene Einträge dazu.');
            le.fit.textContent = cur || '✓';
            strip.mark(done, cur);
            ctx.info.textContent = [cur ? t('Buchstabe %s von %s', done.size + 1, letters.length) : '', count ? t('Thema') + ' ' + count : ''].filter(Boolean).join(' · ');
            prevBtn.disabled = hist.length < 2;
            layout();
            if (say && cur) SK.speak(cur);
        };
        const end = ui.endCard(ctx, () => newTheme());
        const newTheme = () => {
            end.hide();
            const items = SK.items('abc-themen');
            const r = SK.drawAsk(() => SK.draw('abc', items));
            if (r.ended) return end.show(['🎉 ' + t('Geschafft!'), t('Alle %s Themen waren dran.', r.ended.total)]);
            theme = r.it;
            if (theme) { const pi = SK.pileInfo('abc', items); count = pi.seen + ' / ' + pi.total; }
            seq = random ? SK.shuffle([...letters]) : [...letters];
            done = new Set(); cur = seq[0]; hist = [cur];
            paint(false);
            if (theme) SK.speak(theme.x + '. ' + cur);
        };
        const next = () => {
            if (end.go()) return;
            done.add(cur);
            const i = seq.indexOf(cur);
            cur = seq.slice(i + 1).concat(seq.slice(0, i)).find(c => !done.has(c)) || '';
            if (!cur) { paint(false); return end.show(['🎉 ' + t('Einmal durchs ganze Alphabet!')], t('Mit „Weiter“ kommt ein neues Thema.')); }
            hist.push(cur);
            paint(true);
        };
        const prev = () => { end.hide(); if (hist.length < 2) return; if (cur) hist.pop(); cur = hist[hist.length - 1]; done.delete(cur); paint(true); };
        const prevBtn = h('button', { class: 'btn big', type: 'button', onclick: prev, 'aria-label': t('Zurück') }, ui.icon('prev'));
        ctx.bar.append(prevBtn, big('🔄 ' + t('Neues Thema'), newTheme), h('button', { class: 'btn big primary grow', type: 'button', onclick: next }, t('Weiter'), ui.icon('next')));
        split.addEventListener('click', next);
        stageKeys(ctx, next, prev);
        onSize(ctx, layout);
        newTheme();
    };

    /** Stadt, Land, Fluss: Buchstabe und Kategorie stehen nebeneinander und lassen sich einzeln oder zusammen neu ziehen. */
    T.slf = ctx => {
        const letters = lettersOf(ctx), n = ctx.opt('n', 1);
        const src = SK.aud() === 'kinder' ? 'kategorien-kinder' : ctx.opt('set', 'gross') === 'klassisch' ? 'kategorien-klassisch' : 'kategorien';
        const le = paneOf('a abc-letter'), ca = paneOf('q abc-theme', n > 1 ? t('Kategorien') : t('Kategorie'));
        const strip = letterStrip(ctx, letters, c => { end.hide(); if (cur) done.add(cur); cur = c; paint(true); });
        const split = h('div', { class: 'split' }, le.pane, ca.pane);
        ctx.main.append(split, strip.box);
        let cur = '', cats = [], done = new Set();
        const layout = () => {
            split.classList.toggle('side', split.clientWidth > split.clientHeight * 1.1);
            strip.size();
            ui.fit(le.fit); ui.fit(ca.fit);
        };
        const paint = say => {
            le.fit.textContent = cur;
            ca.fit.className = 'fit' + (cats.length > 1 ? ' lines' : '');
            ca.fit.replaceChildren(...(cats.length > 1 ? cats.map(c => h('div', { text: c })) : [cats[0] || '']));
            strip.mark(done, cur);
            layout();
            if (say) SK.speak(cur + '. ' + cats.join(', '));
        };
        const newLetter = () => {
            if (cur) done.add(cur);
            let left = letters.filter(c => !done.has(c));
            if (!left.length) { done = new Set(); left = letters.filter(c => c !== cur); msg = t('Alle Buchstaben waren dran.'); }
            cur = SK.pick(left);
        };
        const newCats = () => {
            cats = [];
            for (let i = 0; i < n * 3 && cats.length < n; i++) {
                const r = SK.drawAsk(() => SK.draw('slf-' + src, SK.items(src)));
                if (r.ended) msg = t('Alle %s Kategorien waren dran.', r.ended.total);
                if (r.it && !cats.includes(r.it.x)) cats.push(r.it.x);
            }
        };
        /* War ein Topf leer, kommt erst der Hinweis und mit dem nächsten Antippen die neue Aufgabe */
        let msg = '';
        const end = ui.endCard(ctx, () => paint(true));
        const draw = f => { if (end.go()) return; f(); paint(!msg); if (msg) end.show(['🎉 ' + msg], t('Ab jetzt wird neu gemischt. Antippen geht weiter.')); msg = ''; };
        const both = () => draw(() => { newLetter(); newCats(); });
        ctx.bar.append(big('🔤 ' + t('Neuer Buchstabe'), () => draw(newLetter)), big('🗂️ ' + t('Neue Kategorie'), () => draw(newCats)), h('button', { class: 'btn big primary grow', type: 'button', onclick: both }, t('Beides neu'), ui.icon('next')));
        ctx.info.textContent = t('Wer findet zuerst etwas Passendes?');
        split.addEventListener('click', both);
        stageKeys(ctx, both);
        onSize(ctx, layout);
        both();
    };

    /** Buchstabe ziehen: ein zufälliger Buchstabe ohne Wiederholung, die Leiste zeigt, welche schon gezogen sind. */
    T.buchstabe = ctx => {
        const letters = [...SK.loc(ctx.opt('alle', false) ? '_alphabetFull' : '_alphabet')];
        const le = paneOf('q abc-letter');
        const strip = letterStrip(ctx, letters, c => { end.hide(); if (cur) done.add(cur); done.delete(c); cur = c; paint(); });
        ctx.main.append(le.pane, strip.box);
        let cur = '', done = new Set();
        const layout = () => { strip.size(); ui.fit(le.fit); };
        const paint = () => { le.fit.textContent = cur || '?'; strip.mark(done, cur); ctx.info.textContent = t('%s von %s gezogen', done.size + (cur ? 1 : 0), letters.length); layout(); };
        let last = '';
        const end = ui.endCard(ctx, () => next());
        const next = () => {
            if (end.go()) return;
            if (cur) done.add(cur);
            let left = letters.filter(c => !done.has(c));
            if (!left.length) { done = new Set(); last = cur; cur = ''; return end.show(['🎉 ' + t('Alle Buchstaben waren dran.')]); }
            if (last && left.length > 1) left = left.filter(c => c !== last);
            last = '';
            cur = SK.pick(left); paint(); SK.speak(cur);
        };
        ctx.bar.append(big(t('Von vorn'), () => { end.hide(); done = new Set(); cur = ''; paint(); }), h('button', { class: 'btn big primary grow', type: 'button', onclick: next }, t('Ziehen'), ui.icon('next')));
        le.pane.addEventListener('click', next);
        stageKeys(ctx, next);
        onSize(ctx, layout);
        next();
    };
})();
