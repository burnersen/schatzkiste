/* Schatzkiste – Werkzeuge und Übungen mit eigener Bedienung: Würfel, Timer, Punktetafel, Wer ist dran?, Gruppen, Bingo, Glücksrad,
   Atmen, Kalenderblatt, Paare finden, 3 Wörter Geschichte. Jede Funktion baut sich in den Rahmen (ctx.main, ctx.bar). */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, ui = SK.ui, T = SK.tools = {};
    const big = (label, f, cls) => h('button', { class: 'btn big grow ' + (cls || ''), type: 'button', text: label, onclick: f });
    const keys = (ctx, f) => ctx.on(document, 'keydown', e => { if (SK.$('#layer').childElementCount || e.target.matches('input, textarea, select')) return; if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); f(); } else if (e.key === 'Escape') ui.back(); });

    /* ---------- Würfel ---------- */
    const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8], 8: [0, 1, 2, 3, 5, 6, 7, 8], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
    T.wuerfel = ctx => {
        const n = ctx.opt('n', 1), sides = ctx.opt('sides', 6), face = ctx.opt('face', 'augen');
        const box = h('div', { class: 'dice' }), sum = h('div', { class: 'dice-sum' });
        ctx.main.append(box, sum);
        let busy = false;
        const die = v => sides <= 9 && face === 'augen' ? h('div', { class: 'die' }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[v].includes(i) ? 'on' : '' }))) : h('div', { class: 'die num', text: v });
        const show = vals => { box.replaceChildren(...vals.map(die)); box.style.setProperty('--n', vals.length); };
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
            ui.wake(true);
            run = setInterval(() => { left = Math.max(0, (endAt - Date.now()) / 1000); if (left <= 0) { stop(); SK.gong(); setTimeout(SK.gong, 900); ui.wake(false); } paint(); }, 200);
            paint();
        };
        const setT = s => { stop(); total = left = s; SK.opt(ctx.mod.id, 'sec', undefined, s); paint(); };
        const startBtn = big('', toggle, 'primary');
        const chips = h('div', { class: 'chips center' }, [30, 60, 120, 180, 300, 600, 900].map(s => h('button', { class: 'chip', type: 'button', text: s < 60 ? s + ' s' : (s / 60) + ' min', onclick: () => setT(s) })),
            h('button', { class: 'chip', type: 'button', text: t('Andere Zeit'), onclick: async () => { const v = await ui.prompt(t('Andere Zeit'), t('Minuten'), '', { yes: t('Übernehmen') }); const m = parseFloat(String(v || '').replace(',', '.')); if (m > 0 && m <= 180) setT(Math.round(m * 60)); } }));
        ctx.main.append(chips);
        ctx.bar.append(big(t('Zurücksetzen'), () => setT(total)), startBtn);
        keys(ctx, toggle);
        ctx.on(window, 'resize', SK.debounce(paint, 120));
        paint();
        return () => { stop(); ui.wake(false); };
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
                h('div', { class: 'team-p', text: tm.p }),
                h('div', { class: 'team-btns' }, h('button', { class: 'btn big', type: 'button', text: '−', 'aria-label': t('Punkt abziehen'), onclick: () => { tm.p--; save(); draw(); } }), h('button', { class: 'btn big primary', type: 'button', text: '+', 'aria-label': t('Punkt geben'), onclick: () => { tm.p++; save(); draw(); } })),
                teams.length > 1 ? h('button', { class: 'linkbtn', type: 'button', text: t('Entfernen'), onclick: () => { teams.splice(i, 1); save(); draw(); } }) : null)));
            box.style.setProperty('--n', teams.length);
        };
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
        const next = () => {
            const l = namesOf();
            if (!l || !l.rec.names.length) { pane.replaceChildren(h('div', { class: 'fit', text: t('Noch keine Namen.') })); ui.fit(pane.firstChild, 120); return; }
            const items = l.rec.names.map(n => ({ id: n, x: n })), it = SK.draw('names:' + l.key, items), pi = SK.pileInfo('names:' + l.key, items);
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
            if (!l || l.rec.names.length < 2) { box.replaceChildren(h('p', { class: 'hint', text: t('Zum Einteilen braucht es mindestens zwei Namen.') })); return; }
            const mix = SK.shuffle(l.rec.names), gs = Array.from({ length: Math.min(n, mix.length) }, () => []);
            mix.forEach((nm, i) => gs[i % gs.length].push(nm));
            box.replaceChildren(...gs.map((g, i) => h('div', { class: 'group' }, h('h2', { text: t('Gruppe %s', i + 1) }), h('ul', {}, g.map(nm => h('li', { text: nm }))))));
        };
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
            ui.fit(ball);
            board.replaceChildren(...Array.from({ length: max }, (_, i) => h('span', { class: drawn.includes(i + 1) ? (i + 1 === last ? 'on last' : 'on') : '', text: i + 1 })));
            board.style.setProperty('--n', max === 75 ? 15 : 10);
            ctx.info.textContent = t('%s von %s gezogen', drawn.length, max);
        };
        const next = () => {
            const left = Array.from({ length: max }, (_, i) => i + 1).filter(n => !drawn.includes(n));
            if (!left.length) return SK.toast(t('Alle Zahlen sind gezogen.'));
            const n = SK.pick(left);
            drawn.push(n); SK.ls.set('bingo' + max, drawn); paint();
            SK.speak(letter(n) + n);
        };
        ctx.bar.append(big(t('Neue Runde'), async () => { if (!drawn.length || await ui.confirm(t('Neue Runde?'), t('Alle gezogenen Zahlen werden gelöscht.'))) { drawn = []; SK.ls.set('bingo' + max, drawn); paint(); } }), big(t('Zahl ziehen'), next, 'primary'));
        pane.addEventListener('click', next);
        keys(ctx, next);
        ctx.on(window, 'resize', SK.debounce(paint, 120));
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
            setTimeout(() => { busy = false; res.textContent = entries[i]; ui.fit(res, 200); SK.speak(entries[i]); }, 4100);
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
        ui.wake(true);
        setTimeout(cycle, 300);
        ctx.bar.append(big(t('Fertig'), () => ui.back(), 'primary'));
        return () => { run = false; clearTimeout(timer); ui.wake(false); };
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
        return SK.cardStage(Object.assign(ctx, { mod: Object.assign({}, ctx.mod, { lvl: false, make: () => { i = (i + 1) % cards.length; return Object.assign({ count: (i + 1) + ' / ' + cards.length }, cards[i]); } }) }));
    };

    /* ---------- Paare finden ---------- */
    T.paare = ctx => {
        const pairsN = ctx.opt('n', SK.aud() === 'senioren' || SK.aud() === 'alle' ? 8 : 6), kind = ctx.opt('kind', 'bild');
        const box = h('div', { class: 'memo' });
        ctx.main.append(box);
        let open = [], found = 0, moves = 0, lock = false;
        const start = () => {
            let pairs;
            if (kind === 'wort') pairs = SK.sample(SK.items('zwillinge').filter(x => x.a && x.a.length < 14 && x.x.length < 22), pairsN).map(p => [p.x.replace(/\s*(\.\.\.|…)\s*$/, ''), p.a]);
            else pairs = SK.sample(SK.items('symbole'), pairsN).map(s => [s.x, kind === 'bildwort' ? s.a : s.x]);
            const cards = SK.shuffle(pairs.flatMap((p, i) => [{ k: i, v: p[0] }, { k: i, v: p[1] }]));
            open = []; found = 0; moves = 0; lock = false;
            const colsN = Math.ceil(Math.sqrt(cards.length * (ctx.main.clientWidth > ctx.main.clientHeight ? 1.6 : .7)));
            box.style.setProperty('--n', Math.min(colsN, cards.length));
            box.replaceChildren(...cards.map((c, idx) => {
                const b = h('button', { class: 'memo-card' + (kind === 'bild' ? ' emo' : c.v.length > 3 ? ' word' : ' emo'), type: 'button', 'aria-label': t('Karte %s', idx + 1) }, h('span', { text: c.v }));
                b.addEventListener('click', () => flip(b, c));
                return b;
            }));
            info();
        };
        const info = () => { ctx.info.textContent = t('%s von %s Paaren', found, pairsN) + (SK.aud() === 'demenz' ? '' : ' · ' + t('%s Züge', moves)); };
        const flip = (b, c) => {
            if (lock || b.classList.contains('up')) return;
            b.classList.add('up'); open.push([b, c]);
            if (open.length < 2) return;
            moves++;
            const [[b1, c1], [b2, c2]] = open;
            if (c1.k === c2.k) { b1.classList.add('done'); b2.classList.add('done'); open = []; found++; if (found === pairsN) { SK.gong(); SK.toast(t('Geschafft! Alle Paare gefunden.'), 4000); } }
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
        const drawOne = i => { const s = src(), ids = n <= 3 ? s[i % 3] : s[Math.min(i, 2) === 2 ? 2 : i]; const it = SK.draw('w3-' + ids.join(), SK.items(ids)); return it ? it.x : '?'; };
        const paint = () => {
            box.replaceChildren(...wordsNow.map((w, i) => { const el = h('div', { class: 'fit', text: w }); const cell = h('button', { class: 'w3-cell', type: 'button', title: t('Nur dieses Wort neu ziehen'), onclick: () => { wordsNow[i] = drawOne(i); save(); paint(); } }, el); return cell; }));
            box.style.setProperty('--n', wordsNow.length);
            SK.$$('.fit', box).forEach(el => ui.fit(el, 300));
            SK.ls.set('w3', wordsNow);
        };
        const save = () => SK.ls.set('w3', wordsNow);
        const all = () => { wordsNow = Array.from({ length: n }, (_, i) => drawOne(i)); paint(); SK.speak(wordsNow.join(', ')); };
        const own = async () => {
            const v = await ui.prompt(t('Eigene Wörter'), t('Wörter mit Komma oder in neuen Zeilen'), wordsNow.join(', '), { multi: true, yes: t('Zeigen') });
            if (v == null) return;
            const l = v.split(/[,\n]/).map(x => x.trim()).filter(Boolean).slice(0, 6);
            if (l.length) { wordsNow = l; paint(); }
        };
        ctx.bar.append(big('✏️ ' + t('Eigene Wörter'), own), big('🎲 ' + t('Neue Wörter'), all, 'primary'));
        ctx.info.textContent = t('Erfindet zusammen eine Geschichte, in der alle Wörter vorkommen. Antippen zieht ein einzelnes Wort neu.');
        keys(ctx, all);
        ctx.on(window, 'resize', SK.debounce(paint, 120));
        ctx.on(window, 'sk-look', SK.debounce(paint, 120));
        if (wordsNow.length === n) paint(); else all();
    };
})();
