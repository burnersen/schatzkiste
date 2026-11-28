/* Schatzkiste – Bedienung: Wege durch die App (Startseite, Schublade, Übung), Fenster, Bausteine für Formulare,
   der Rahmen jeder Übung (oben Zurück und Werkzeuge, in der Mitte der Inhalt so groß wie möglich, unten Zurück, Lösung, Weiter). */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, $ = SK.$;
    const ui = SK.ui = {};

    /* ---------- Kein Heranzoomen: schnelles Tippen bleibt Tippen, auch auf älteren iPads. Zwei Finger zoomen ebenfalls nicht. ---------- */
    (() => {
        let last = 0, sx = 0, sy = 0;
        const typing = el => el && el.closest && el.closest('input, textarea, select, [contenteditable]');
        document.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: false });
        document.addEventListener('touchend', e => {
            const now = Date.now(), c = e.changedTouches[0], tap = Math.abs(c.clientX - sx) < 12 && Math.abs(c.clientY - sy) < 12;
            if (tap && now - last < 380 && e.cancelable && !typing(e.target)) { e.preventDefault(); const el = document.elementFromPoint(c.clientX, c.clientY) || e.target; if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
            last = tap ? now : 0;
        }, { passive: false });
        for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, e => { if (!typing(e.target)) e.preventDefault(); }, { passive: false });
    })();

    const ICONS = {
        back: 'M15 5l-7 7 7 7', menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
        edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z',
        next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', search: 'M10.5 17a6.5 6.5 0 110-13 6.5 6.5 0 010 13zM20 20l-4.6-4.6',
        eye: 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z', sound: 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11',
        info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 100 18 9 9 0 000-18z', print: 'M7 8V4h10v4M7 17H4v-7h16v7h-3M7 14h10v6H7z', check: 'M5 12.5l4.5 4.5L19 7.5',
    };
    ui.icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('ic'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[n] || ''); s.append(p); return s; };
    ui.ibtn = (icon, label, onclick, cls) => h('button', { class: 'iconbtn ' + (cls || ''), type: 'button', 'aria-label': label, title: label, onclick }, ui.icon(icon));

    /* ---------- Bausteine für Formulare ---------- */
    ui.seg = (choices, val, onpick) => {
        const box = h('div', { class: 'seg', role: 'group' });
        for (const [v, label] of choices) box.append(h('button', { type: 'button', class: v === val ? 'sel' : '', 'aria-pressed': String(v === val), text: label, onclick: e => { [...box.children].forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('sel'); e.currentTarget.setAttribute('aria-pressed', 'true'); onpick(v); } }));
        return box;
    };
    ui.range = (label, min, max, step, val, onchange, fmt) => {
        const out = h('output', { text: fmt ? fmt(+val) : val });
        const inp = h('input', { type: 'range', min, max, step, value: val, oninput: () => { out.textContent = fmt ? fmt(+inp.value) : inp.value; onchange(+inp.value); } });
        return h('label', { class: 'field range' }, h('span', {}, label, ' ', out), inp);
    };
    ui.check = (label, val, onchange) => {
        const inp = h('input', { type: 'checkbox', checked: val, onchange: () => onchange(inp.checked) });
        return h('label', { class: 'check' }, inp, h('span', { text: label }));
    };
    ui.field = (label, input, hint) => h('label', { class: 'field' }, h('span', { text: label }), input, hint ? h('small', { text: hint }) : null);
    ui.btn = (label, onclick, cls) => h('button', { class: 'btn ' + (cls || ''), type: 'button', text: label, onclick });

    /* ---------- Fenster ---------- */
    const layer = () => $('#layer');
    /** Fenster von unten (Handy) bzw. in der Mitte (Tablet, Rechner). Liefert { close }. */
    ui.sheet = (title, body, opts) => {
        opts = opts || {};
        const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); if (opts.onclose) opts.onclose(); if (last && last.focus) last.focus(); };
        const last = document.activeElement;
        const onKey = e => { if (e.key === 'Escape' && layer().lastElementChild === wrap) { e.stopPropagation(); close(); } };
        const panel = h('div', { class: 'sheet' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
            h('header', { class: 'sheet-top' }, h('h2', { text: title }), ui.ibtn('close', t('Schließen'), close)),
            h('div', { class: 'sheet-body' }, body),
            opts.foot ? h('footer', { class: 'sheet-foot' }, opts.foot) : null);
        const wrap = h('div', { class: 'backdrop', onclick: e => { if (e.target === wrap) close(); } }, panel);
        layer().append(wrap);
        document.addEventListener('keydown', onKey, true);
        const f = panel.querySelector('input:not([type=hidden]), textarea, select');
        if (f && opts.focus !== false && matchMedia('(hover: hover)').matches) f.focus();
        return { close, panel };
    };
    ui.confirm = (title, text, yes, danger) => new Promise(res => {
        let done = false;
        const s = ui.sheet(title, h('p', { text }), { onclose: () => { if (!done) res(false); }, foot: [ui.btn(t('Abbrechen'), () => s.close()), ui.btn(yes || t('Ja'), () => { done = true; s.close(); res(true); }, danger ? 'danger' : 'primary')] });
    });
    ui.prompt = (title, label, val, opts) => new Promise(res => {
        opts = opts || {};
        let done = false;
        const inp = opts.multi ? h('textarea', { rows: 6, value: val || '' }) : h('input', { type: 'text', value: val || '', maxlength: opts.max || 200 });
        const ok = () => { done = true; s.close(); res(inp.value.trim()); };
        if (!opts.multi) inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
        const s = ui.sheet(title, ui.field(label, inp, opts.hint), { onclose: () => { if (!done) res(null); }, foot: [ui.btn(t('Abbrechen'), () => s.close()), ui.btn(opts.yes || t('Speichern'), ok, 'primary')] });
        inp.focus();
    });
    ui.closeAll = () => { layer().replaceChildren(); };

    /* ---------- Wege durch die App ---------- */
    let cleanup = null;
    const route = () => {
        if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
        ui.closeAll();
        if (SK.speakStop) SK.speakStop();
        const p = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
        const app = $('#app');
        app.replaceChildren();
        app.className = '';
        window.scrollTo(0, 0);
        if (p[0] === 'd' && SK.DRAWERS[p[1]]) return SK.screens.drawer(app, p[1]);
        if (p[0] === 'm' && SK.mod(p[1])) { cleanup = SK.stage(app, SK.mod(p[1]), p.slice(2).join('/')); return; }
        SK.screens.home(app);
    };
    ui.go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
    ui.back = () => { if (history.length > 1 && ui.depth > 0) history.back(); else ui.go('#/'); };
    ui.depth = 0;
    window.addEventListener('hashchange', () => { ui.depth++; route(); });
    ui.start = route;
    ui.refresh = route;

    /* ---------- Einpassen: jede Anzeige so groß, wie ihr Feld es hergibt ---------- */
    /** Kleinste Schrift, die aus der Runde noch gut lesbar ist. Passt ein langer Text damit nicht ins Feld, wird er geblättert statt verkleinert. */
    ui.readable = () => Math.max(19, Math.round(Math.min(innerWidth, innerHeight) * .036));
    /** Text randvoll einpassen: größte Schrift, bei der nichts übersteht und kein Wort getrennt wird.
        Listen (.lines) dürfen dafür in zwei oder drei Spalten laufen. Lange Texte bleiben lesbar und lassen sich blättern. */
    ui.fit = (el, max) => {
        const box = el.parentElement;
        if (!box || !box.clientHeight) return;
        const scale = +getComputedStyle(document.documentElement).getPropertyValue('--stage') || 1;
        el.classList.remove('long', 'multi'); box.classList.remove('scrolly');
        const cs = getComputedStyle(box), innerH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const room = () => innerH - [...box.children].filter(c => c !== el).reduce((a, c) => { const m = getComputedStyle(c); return a + c.offsetHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom); }, 0);
        const top = Math.max(16, Math.min(innerH * 1.05, max || 1200) * scale);
        const search = () => {
            let lo = 12, hi = top;
            for (let i = 0; i < 12; i++) {
                const mid = (lo + hi) / 2;
                el.style.fontSize = mid + 'px';
                if (el.scrollWidth <= el.clientWidth + 1 && el.offsetHeight <= room() + 1) lo = mid; else hi = mid;
            }
            return Math.floor(lo);
        };
        let best = search(), cols = 1;
        const n = el.classList.contains('lines') ? el.children.length : 0;
        if (n >= 4) for (let c = 2; c <= 3 && n / c >= 2; c++) {
            el.classList.add('multi'); el.style.setProperty('--cols', c); el.style.setProperty('--rows', Math.ceil(n / c));
            const v = search();
            if (v > best * 1.12) { best = v; cols = c; }
        }
        el.classList.toggle('multi', cols > 1);
        if (cols > 1) { el.style.setProperty('--cols', cols); el.style.setProperty('--rows', Math.ceil(n / cols)); }
        const min = Math.round(ui.readable() * scale);
        if (best < min && el.textContent.length > 60) { el.classList.remove('multi'); el.classList.add('long'); box.classList.add('scrolly'); best = min; box.scrollTop = 0; }
        el.style.fontSize = best + 'px';
    };
    /** Bilder aus Bausteinen (Münzen, Farbwörter, Gruppen) wachsen lassen: größte Schrift, bei der der Baustein in sein Feld passt. Maße im Baustein stehen in em. */
    ui.grow = (node, max, min) => {
        const box = node.parentElement;
        if (!box || !box.clientHeight) return;
        const cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        let lo = min || 8, hi = max || 600;
        for (let i = 0; i < 12; i++) {
            const mid = (lo + hi) / 2;
            node.style.fontSize = mid + 'px';
            if (node.scrollWidth <= W + 1 && node.offsetWidth <= W + 1 && node.offsetHeight <= H + 1 && node.scrollHeight <= H + 1) lo = mid; else hi = mid;
        }
        node.style.fontSize = Math.floor(lo) + 'px';
    };
    /** Bestes Raster für n gleich große Felder in einer Fläche: { cols, rows, size }. ratio = Breite durch Höhe eines Feldes. */
    ui.grid = (n, W, H, ratio, gap) => {
        let best = { cols: 1, rows: n, size: 0 };
        ratio = ratio || 1; gap = gap || 0;
        for (let c = 1; c <= n; c++) {
            const r = Math.ceil(n / c), size = Math.min((W - gap * (c - 1)) / c / ratio, (H - gap * (r - 1)) / r);
            if (size > best.size) best = { cols: c, rows: r, size };
        }
        return best;
    };

    /* ---------- Vorlesen ---------- */
    SK.speak = text => {
        if (!SK.set.speak || !window.speechSynthesis || !text) return;
        try {
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(String(text).replace(/\.\.\.|…/g, ' … ').replace(/_+/g, ' … '));
            u.lang = SK.loc('_locale'); u.rate = .9;
            const v = speechSynthesis.getVoices().filter(x => x.lang && x.lang.toLowerCase().startsWith(SK.lang));
            if (v.length) u.voice = v.find(x => x.localService) || v[0];
            speechSynthesis.speak(u);
        } catch (e) {}
    };
    SK.speakStop = () => { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} };

    /* ---------- Gong (ohne Tondatei, aus dem Tongenerator des Browsers) ---------- */
    let actx = null;
    SK.gong = () => {
        try {
            actx = actx || new (window.AudioContext || window.webkitAudioContext)();
            if (actx.state === 'suspended') actx.resume();
            const now = actx.currentTime;
            for (const [f, g] of [[196, .5], [392, .25], [587, .12]]) {
                const o = actx.createOscillator(), a = actx.createGain();
                o.type = 'sine'; o.frequency.value = f;
                a.gain.setValueAtTime(0, now); a.gain.linearRampToValueAtTime(g, now + .02); a.gain.exponentialRampToValueAtTime(.001, now + 3);
                o.connect(a).connect(actx.destination); o.start(now); o.stop(now + 3.1);
            }
        } catch (e) {}
    };

    /* ---------- Bildschirm anlassen, Vollbild ---------- */
    let lock = null;
    ui.wake = async on => {
        try {
            if (on && navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
            if (!on && lock) { await lock.release(); lock = null; }
        } catch (e) {}
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.body.classList.contains('present')) ui.wake(true); });
    ui.present = on => {
        document.body.classList.toggle('present', on);
        ui.wake(on);
        try {
            if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
            if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
        } catch (e) {}
        window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('present')) ui.present(false); });

    /* ---------- Der Rahmen einer Übung ---------- */
    const AUD_LVL = { demenz: 1, kinder: 1, senioren: 2, alle: 2 };
    let gens = SK.ls.get('gens', {});
    const saveGens = SK.debounce(() => SK.ls.set('gens', gens), 400);
    SK.gensClear = () => { gens = {}; SK.ls.del('gens'); };

    SK.stage = (app, mod, arg) => {
        SK.recent.add(mod.id);
        app.className = 'stage';
        const opt = (k, def) => SK.opt(mod.id, k, def);
        const title = h('h1', { text: t(mod.name) });
        const favBtn = ui.ibtn('star', t('Favorit'), () => { favBtn.classList.toggle('on', SK.fav.toggle(mod.id)); });
        favBtn.classList.toggle('on', SK.fav.has(mod.id));
        const tools = h('div', { class: 'tools' });
        const top = h('header', { class: 'top' }, ui.ibtn('back', t('Zurück'), () => { if (document.body.classList.contains('present')) ui.present(false); else ui.back(); }), title, tools);
        const info = h('div', { class: 'stage-info' });
        const main = h('main', { class: 'stage-main' });
        const bar = h('footer', { class: 'bar' });
        const planStrip = SK.plan && SK.plan.strip ? SK.plan.strip(mod) : null;
        app.append(top, info, main, bar, planStrip);
        const offs = [];
        const ctx = { mod, arg, opt, main, bar, info, tools, title, on: (target, ev, f, o) => { target.addEventListener(ev, f, o); offs.push(() => target.removeEventListener(ev, f, o)); }, redraw: () => {} };

        const optsBtn = () => ui.ibtn('gear', t('Anpassen'), () => SK.stageOpts(mod, () => ui.refresh()));
        const addTools = (...b) => tools.append(...b.filter(Boolean));
        const howBtn = mod.how ? ui.ibtn('info', t('So geht es'), () => ui.sheet(t(mod.name), h('div', { class: 'how' }, h('p', { text: t(mod.how) }), mod.goals ? h('p', { class: 'hint', text: t('Trainiert:') + ' ' + mod.goals.map(g => t(g)).join(', ') }) : null))) : null;
        const fullBtn = ui.ibtn('full', t('Vollbild für die Runde'), () => ui.present(!document.body.classList.contains('present')));

        let end = null;
        if (mod.render) {
            addTools(howBtn, favBtn, (mod.opts || []).length ? optsBtn() : null, mod.src ? ui.ibtn('edit', t('Inhalte bearbeiten'), () => SK.edit.open([].concat(mod.src)[0])) : null, fullBtn);
            end = mod.render(ctx);
        } else {
            addTools(howBtn, favBtn, optsBtn(), mod.src ? ui.ibtn('edit', t('Inhalte bearbeiten'), () => SK.edit.open(SK.modSrc(mod)[0])) : null, fullBtn);
            end = SK.cardStage(ctx);
        }
        return () => { offs.forEach(f => f()); if (end) end(); if (document.body.classList.contains('present')) ui.present(false); };
    };

    /** Quelle einer Übung: für Kinder die Kinder-Sammlung, wenn es eine gibt */
    SK.modSrc = mod => [].concat(SK.aud() === 'kinder' && mod.srcK ? mod.srcK : mod.src || []);

    /** Regler einer Übung: Stufe, Sanduhr und was die Übung selbst mitbringt */
    SK.modOpts = mod => {
        const o = [...(mod.opts || [])];
        if (!mod.render) {
            if (mod.lvl !== false) o.unshift({ k: 'lvl', label: 'Stufe', choices: [[1, 'leicht'], [2, 'mittel'], [3, 'schwer']], def: AUD_LVL[SK.aud()] });
            if (SK.aud() !== 'demenz') o.push({ k: 'timer', label: 'Sanduhr', choices: [[0, 'aus'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [300, '5 min']], def: 0 });
        }
        return o;
    };
    SK.stageOpts = (mod, done) => {
        const body = h('div', { class: 'form' });
        for (const o of SK.modOpts(mod)) {
            const cur = SK.opt(mod.id, o.k, o.def);
            body.append(h('h3', { text: t(o.label) }));
            if (o.type === 'check') body.append(ui.check(t(o.text || o.label), !!cur, v => SK.opt(mod.id, o.k, undefined, v)));
            else if (o.type === 'range') body.append(ui.range('', o.min, o.max, o.step || 1, cur, v => SK.opt(mod.id, o.k, undefined, v)));
            else body.append(ui.seg(o.choices.map(([v, l]) => [v, t(l)]), cur, v => SK.opt(mod.id, o.k, undefined, v)));
        }
        if (!mod.render) body.append(ui.btn(t('Von vorn beginnen (alles wieder im Topf)'), () => { SK.pileReset(mod.id); for (const k in gens) if (k.startsWith(mod.id + ':')) delete gens[k]; saveGens(); SK.toast(t('Alles ist wieder im Topf.')); }));
        ui.sheet(t('Anpassen') + ': ' + t(mod.name), body, { onclose: done });
    };

    /** Rahmen für alle Übungen, die Karte um Karte zeigen: Inhalt, Lösung auf Wunsch, Weiter. Die Karte liefert mod.make oder die Sammlung. */
    SK.cardStage = ctx => {
        const { mod, main, bar, info } = ctx;
        const lvl = ctx.opt('lvl', AUD_LVL[SK.aud()]);
        const timerSec = SK.aud() === 'demenz' ? 0 : ctx.opt('timer', 0);
        const qBox = h('div', { class: 'pane q' }), aBox = h('div', { class: 'pane a', hidden: true });
        const sand = h('div', { class: 'sand', hidden: true }, h('i', {}));
        main.append(qBox, aBox);
        main.before(sand);
        const hist = [];
        let pos = -1, shown = false, covered = false, timer = 0;

        /* Ein Feld füllen: Überschrift (klein, oben), Inhalt (Text, Zeilen oder Baustein) so groß wie möglich, Hinweis (klein, unten) */
        const paint = (box, v, max, head, note) => {
            box.replaceChildren(); box.classList.remove('scrolly');
            if (v == null || v === '') return;
            if (typeof v === 'function') v = v();
            if (head) box.append(h('div', { class: 'pane-head', text: head }));
            if (v && v.nodeType) {
                const wrap = h('div', { class: 'fitnode' }, v);
                box.append(wrap);
                if (note) box.append(h('p', { class: 'note', text: note }));
                if (v._fit) v._fit(wrap);
                return;
            }
            const el = h('div', { class: 'fit' + (Array.isArray(v) ? ' lines' : '') });
            if (Array.isArray(v)) v.forEach(line => el.append(h('div', { text: line }))); else el.textContent = v;
            box.append(el);
            if (note) box.append(h('p', { class: 'note', text: note }));
            ui.fit(el, max);
        };
        const plain = v => typeof v === 'string' ? v : Array.isArray(v) ? v.join(', ') : '';
        const stopTimer = () => { clearInterval(timer); timer = 0; sand.hidden = true; };
        const startTimer = () => {
            stopTimer();
            if (!timerSec) return;
            const t0 = Date.now();
            sand.hidden = false; sand.firstChild.style.width = '100%';
            timer = setInterval(() => {
                const left = 1 - (Date.now() - t0) / (timerSec * 1000);
                sand.firstChild.style.width = Math.max(0, left * 100) + '%';
                if (left <= 0) { stopTimer(); SK.gong(); }
            }, 250);
        };
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const layout = () => {
            const it = hist[pos];
            if (!it) return;
            const isNode = typeof it.q === 'function' || (it.q && it.q.nodeType);
            /* Aufdecken derselben Sache (Merkliste, Zahlen merken) oder Antworten, die die Fragen schon enthalten: ein Feld reicht */
            const aOnly = shown && (it.aOnly || (it.hideQ && same(it.q, it.a)));
            main.classList.toggle('solved', shown);
            main.classList.toggle('nodeq', isNode);
            const row = shown && !aOnly && main.clientWidth > main.clientHeight * (isNode || main.clientHeight < 340 ? 1.5 : 2.1);
            main.classList.toggle('side', row);
            aBox.hidden = !shown;
            qBox.hidden = aOnly;
            if (!aOnly) paint(qBox, covered ? (it.coverQ || t('Was war zu sehen?')) : it.q, shown && !isNode && !row ? 320 : 0, covered ? '' : it.head);
            if (shown) paint(aBox, it.a, 0, '', it.n);
            if (shown && !aOnly && !isNode) qBox.classList.toggle('keep', qBox.classList.contains('scrolly'));
            solveBtn.hidden = !it.a && !it.hideQ;
            solveBtn.textContent = it.hideQ && !covered && !shown ? t('Verdecken') : shown ? t('Lösung verdecken') : t(it.solveLabel || mod.solveLabel || 'Lösung zeigen');
            prevBtn.disabled = pos <= 0;
            info.textContent = [it.label ? t(it.label) : '', it.count || ''].filter(Boolean).join(' · ');
        };
        const show = () => { shown = false; covered = false; layout(); startTimer(); const it = hist[pos]; if (it) SK.speak(it.say || plain(it.q)); };
        const next = () => {
            if (pos < hist.length - 1) { pos++; return show(); }
            let it = null;
            if (mod.make) it = mod.make.uniq ? fresh() : mod.make(ctx, lvl);
            else {
                const items = SK.items(SK.modSrc(mod), { lvl: mod.lvl === false ? 0 : lvl, tag: mod.tag });
                const d = SK.draw(mod.id, items);
                if (d) { const pi = SK.pileInfo(mod.id, items); it = { q: mod.hidden ? t('Antippen zum Aufdecken') : d.x, a: mod.hidden ? d.x : d.a, n: mod.hidden ? d.a : d.n, count: pi.seen + ' / ' + pi.total, say: mod.hidden ? ' ' : d.x }; }
            }
            if (!it) { paint(qBox, t('Hier ist noch nichts drin. Über den Stift oben kommen eigene Einträge dazu.')); return; }
            hist.push(it); pos = hist.length - 1;
            if (hist.length > 200) { hist.shift(); pos--; }
            show();
        };
        /* Neu erzeugte Aufgaben ohne Wiederholung: Das Gerät merkt sich je Übung und Stufe, was schon dran war.
           Gibt es keine neue mehr (etwa bei der Uhr auf Stufe leicht), geht es mit einem Hinweis von vorn los. */
        const fresh = () => {
            const key = mod.id + ':' + lvl, mem = gens[key] || [], seen = new Set(mem);
            let it = null, sig = '';
            for (let i = 0; i < 300; i++) {
                it = mod.make(ctx, lvl);
                if (!it) return null;
                sig = it.sig || JSON.stringify([it.head, it.q, it.a, it.label]);
                if (!seen.has(sig)) break;
                if (i === 299) { mem.length = 0; SK.toast(t('Alle Aufgaben dieser Stufe waren schon dran. Es geht von vorn los.')); }
            }
            mem.push(sig);
            gens[key] = mem.slice(-3000);
            saveGens();
            return it;
        };
        const prev = () => { if (pos > 0) { pos--; show(); } };
        const solve = () => {
            const it = hist[pos];
            if (!it) return;
            if (it.hideQ && !covered && !shown) { covered = true; stopTimer(); layout(); return; }
            if (!it.a) return;
            shown = !shown; if (shown) { covered = false; stopTimer(); SK.speak(plain(it.a)); } else if (it.hideQ) covered = true;
            layout();
        };
        /* Weiter per Antippen, Taste oder Klicker: Ein langer Text wird erst zu Ende geblättert, dann kommt die Lösung, dann die nächste Karte */
        const step = () => {
            const sc = [qBox, aBox].find(b => !b.hidden && b.classList.contains('scrolly') && b.scrollTop + b.clientHeight < b.scrollHeight - 8);
            if (sc) { sc.scrollBy({ top: sc.clientHeight * .8, behavior: 'smooth' }); return; }
            const it = hist[pos]; if (it && (it.a || it.hideQ) && !shown) solve(); else next();
        };

        const prevBtn = h('button', { class: 'btn big', type: 'button', onclick: prev, 'aria-label': t('Zurück') }, ui.icon('prev'));
        const solveBtn = h('button', { class: 'btn big grow', type: 'button', onclick: solve });
        const nextBtn = h('button', { class: 'btn big primary grow', type: 'button', onclick: next }, t(mod.nextLabel || 'Weiter'), ui.icon('next'));
        bar.append(prevBtn, solveBtn, nextBtn);
        main.addEventListener('click', e => { if (e.target.closest('button, input, a, .tap-own')) return; step(); });
        ctx.on(document, 'keydown', e => {
            if ($('#layer').childElementCount || e.target.matches('input, textarea, select')) return;
            if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(); }
            else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
            else if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowDown') solve();
            else if (e.key === 'f' || e.key === 'F') ui.present(!document.body.classList.contains('present'));
            else if (e.key === 'Escape') { if (document.body.classList.contains('present')) ui.present(false); else ui.back(); }
        });
        let sx = 0, sy = 0;
        ctx.on(main, 'touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
        ctx.on(main, 'touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) { e.preventDefault(); if (dx < 0) next(); else prev(); } });
        const relayout = SK.debounce(layout, 120);
        ctx.on(window, 'resize', relayout);
        ctx.on(window, 'sk-look', relayout);
        ctx.next = next; ctx.relayout = layout;
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout());
        next();
        return () => { stopTimer(); sand.remove(); };
    };

    /* ---------- Startseite und Schubladen ---------- */
    SK.screens = {};
    const visible = m => { const a = SK.aud(); return !m.off && (a === 'alle' || (m.aud || 'sdk').includes(a[0])); };
    SK.visibleMods = () => SK.mods().filter(visible);

    const modTile = m => h('a', { class: 'tile mod', href: '#/m/' + m.id }, h('span', { class: 'emo', text: m.e }), h('span', { class: 'tx' }, h('b', { text: t(m.name) }), h('small', { text: t(m.desc || '') })));

    SK.screens.home = app => {
        app.className = 'home';
        const aud = SK.aud();
        const q = h('input', { type: 'search', placeholder: t('Übung oder Inhalt suchen'), 'aria-label': t('Suchen'), autocomplete: 'off', enterkeyhint: 'search' });
        const results = h('div', { class: 'results', hidden: true });
        const rest = h('div', {});
        q.addEventListener('input', SK.debounce(() => {
            const s = q.value.trim();
            results.hidden = !s; rest.hidden = !!s;
            if (!s) return;
            const n = SK.norm(s);
            const mods = SK.visibleMods().filter(m => SK.norm(t(m.name) + ' ' + t(m.desc || '')).includes(n)).slice(0, 12);
            const hits = SK.searchItems(s, 30);
            results.replaceChildren(
                mods.length ? h('div', { class: 'grid mods' }, mods.map(modTile)) : null,
                h('div', { class: 'rounds' }, h('a', { class: 'btn primary', href: '#/m/runde/w:' + encodeURIComponent(s) }, '💬 ' + t('Gesprächsrunde zum Thema „%s“', s))),
                hits.length ? h('h2', { text: t('In den Inhalten') }) : null,
                hits.map(x => h('div', { class: 'row hit' }, h('div', {}, h('b', { text: x.item.x }), x.item.a ? h('span', { text: ' → ' + x.item.a }) : null), h('small', { text: x.col.name }))),
                !mods.length && !hits.length ? h('p', { class: 'hint', text: t('Nichts gefunden. Eine Gesprächsrunde dazu geht trotzdem.') }) : null);
        }, 200));
        const favs = SK.fav.list().map(SK.mod).filter(m => m && visible(m));
        const rec = SK.recent.list().map(SK.mod).filter(m => m && visible(m) && !favs.includes(m)).slice(0, 4);
        const plans = SK.db.all('p:');
        rest.append(
            h('div', { class: 'quick' },
                ui.btn('🎲 ' + t('Überrasch mich'), () => { const m = SK.pick(SK.visibleMods().filter(x => x.d !== 'werk' && !x.render)); ui.go('#/m/' + m.id); }, 'primary'),
                ui.btn('🗓️ ' + t('Stunde planen'), () => SK.plan.open()),
                ui.btn('💬 ' + t('Gesprächsrunde'), () => ui.go('#/d/runde'))),
            plans.length ? h('section', {}, h('h2', { text: t('Meine Stunden') }), h('div', { class: 'chips' }, plans.map(p => h('button', { class: 'chip', type: 'button', text: '▶ ' + p.rec.name, onclick: () => SK.plan.run(p.key) })))) : null,
            favs.length ? h('section', {}, h('h2', { text: t('Favoriten') }), h('div', { class: 'grid mods' }, favs.map(modTile))) : null,
            rec.length ? h('section', {}, h('h2', { text: t('Zuletzt benutzt') }), h('div', { class: 'grid mods' }, rec.map(modTile))) : null,
            h('section', {}, h('h2', { text: t('Schubladen') }), h('div', { class: 'grid drawers' }, Object.entries(SK.DRAWERS).map(([id, d]) => {
                const n = SK.visibleMods().filter(m => m.d === id).length;
                if (!n) return null;
                const a = h('a', { class: 'tile drawer', href: '#/d/' + id }, h('span', { class: 'emo', text: d.e }), h('b', { text: t(d.name) }), h('small', { text: t('%s Übungen', n) }));
                a.style.setProperty('--hue', d.hue);
                return a;
            }))),
            h('p', { class: 'foot hint', text: t('Alles Eigene bleibt auf diesem Gerät.') + ' · Schatzkiste ' + SK.v }));
        app.append(
            h('header', { class: 'top' }, h('h1', { class: 'brand' }, h('span', { class: 'emo', text: '🧰' }), 'Schatzkiste'), h('span', { id: 'net', class: 'net', hidden: true }), ui.ibtn('menu', t('Menü'), () => SK.menu())),
            h('div', { class: 'wrap' },
                h('div', { class: 'audrow' }, h('span', { text: t('Für wen?') }), ui.seg([['senioren', t('Senioren')], ['demenz', t('Mit Demenz')], ['kinder', t('Kinder')], ['alle', t('Alle')]], aud, v => { SK.set.aud = v; SK.saveSet(); ui.refresh(); })),
                h('div', { class: 'searchrow' }, ui.icon('search'), q),
                results, rest));
        if (SK.sync) SK.sync.badge();
    };

    SK.screens.drawer = (app, id) => {
        const d = SK.DRAWERS[id];
        app.className = 'home';
        const mods = SK.visibleMods().filter(m => m.d === id);
        const groups = [...new Set(mods.map(m => m.g || ''))];
        const wrap = h('div', { class: 'wrap' });
        wrap.style.setProperty('--hue', d.hue);
        if (d.intro) wrap.append(h('p', { class: 'hint', text: t(d.intro) }));
        for (const g of groups) {
            if (g) wrap.append(h('h2', { text: t(g) }));
            wrap.append(h('div', { class: 'grid mods' }, mods.filter(m => (m.g || '') === g).map(modTile)));
        }
        if (id === 'eigen' || id === 'wort') { /* eigene Sammlungen erscheinen als Übungen in ihrer Schublade, siehe modules.js */ }
        wrap.append(h('div', { class: 'quick' }, ui.btn('＋ ' + t('Eigene Übung anlegen'), () => SK.edit.newCol(id))));
        app.append(h('header', { class: 'top' }, ui.ibtn('back', t('Zurück'), () => ui.go('#/')), h('h1', {}, h('span', { class: 'emo', text: d.e }), ' ', t(d.name))), wrap);
    };

    /* ---------- Menü ---------- */
    SK.menu = () => {
        const row = (emo, label, f, sub) => h('button', { class: 'row link', type: 'button', onclick: () => { s.close(); f(); } }, h('span', { class: 'emo', text: emo }), h('span', { class: 'tx' }, h('b', { text: label }), sub ? h('small', { text: sub }) : null));
        const body = h('div', { class: 'menu' },
            row('🎨', t('Farben und Schrift'), () => SK.look.open(), t('Farbwelten, Großschrift, Farbmischer')),
            row('✏️', t('Inhalte bearbeiten'), () => SK.edit.pick(), t('Einträge ändern, ausblenden, eigene hinzufügen')),
            row('🗓️', t('Stunde planen'), () => SK.plan.open(), t('Übungen zu einer Runde zusammenstellen')),
            row('🖨️', t('Drucken'), () => SK.print.open(), t('Listen und Karten zum Ausschneiden')),
            row('💾', t('Sicherung'), () => SK.backup(), t('Alles Eigene als Datei speichern oder einspielen')),
            row('👤', t('Konto und Abgleich'), () => SK.sync.open(), SK.sync.label()),
            row('⚙️', t('Einstellungen'), () => SK.settings()),
            SK.sync.canUpdate() ? row('🔄', t('Update'), () => SK.sync.updOpen(), SK.sync.upd ? '✨ ' + t('Neu: Schatzkiste %s', SK.sync.upd) : t('Installiert ist Schatzkiste %s.', SK.v)) : null,
            row('ℹ️', t('Über Schatzkiste'), () => SK.about()));
        const s = ui.sheet(t('Menü'), body);
    };

    SK.settings = () => {
        const body = h('div', { class: 'form' },
            h('h3', { text: t('Vorlesen') }),
            ui.check(t('Karten und Lösungen vorlesen'), !!SK.set.speak, v => { SK.set.speak = v; SK.saveSet(); if (v) SK.speak(t('Vorlesen ist eingeschaltet.')); }),
            h('h3', { text: t('Behutsame Themen') }),
            ui.check(t('Fragen zu Krieg, Flucht, Verlust und Krankheit zeigen'), !!SK.set.gentle, v => { SK.set.gentle = v; SK.saveSet(); if (v) ui.sheet(t('Behutsame Themen'), h('p', { text: t('Diese Fragen können schmerzhafte Erinnerungen wecken. Bitte nur in einer vertrauten Runde und mit Zeit verwenden. Niemand muss antworten. Wer erzählt, wird nicht unterbrochen und nicht korrigiert. Gefühle dürfen sein, und danach hilft ein ruhiger, schöner Abschluss, etwa ein Lied.') })); }),
            h('h3', { text: t('Hilfen für die Leitung') }),
            ui.check(t('Tipps unter den Gesprächskarten zeigen'), SK.set.tips !== false, v => { SK.set.tips = v; SK.saveSet(); }),
            SK.uiLangs.length > 1 ? h('h3', { text: t('Sprache') }) : null,
            SK.uiLangs.length > 1 ? ui.seg(SK.uiLangs.map(l => [l, ((window.SK_I18N || {})[l] || {})._name || 'Deutsch']), SK.lang, v => { SK.set.lang = v; SK.saveSet(); location.reload(); }) : null,
            h('h3', { text: t('Zurücksetzen') }),
            ui.btn(t('Alle Ziehstapel leeren (alles wieder im Topf)'), () => { SK.pilesClear(); SK.gensClear(); SK.toast(t('Alles ist wieder im Topf.')); }));
        ui.sheet(t('Einstellungen'), body);
    };

    SK.backup = () => {
        const n = Object.values(SK.db.user).filter(r => !r.del).length;
        const body = h('div', { class: 'form' },
            h('p', { text: t('Die Sicherung enthält alles Eigene: eigene Einträge und Sammlungen, Änderungen, Favoriten, Stundenpläne und die Einstellungen. Zurzeit %s Einträge.', n) }),
            ui.btn(t('Sicherung speichern'), () => SK.download('schatzkiste-sicherung-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(SK.db.exportAll(), null, 1)), 'primary'),
            h('h3', { text: t('Sicherung einspielen') }),
            h('p', { class: 'hint', text: t('Zusammenführen behält alles, was schon da ist. Ersetzen macht dieses Gerät genau so wie die Sicherung.') }),
            ui.btn(t('Datei wählen und zusammenführen'), () => imp('merge')),
            ui.btn(t('Datei wählen und alles ersetzen'), () => imp('replace'), 'danger'));
        const imp = async mode => {
            const text = await SK.pickFile('.json,application/json');
            if (!text) return;
            let data = null; try { data = JSON.parse(text); } catch (e) {}
            if (mode === 'replace' && !await ui.confirm(t('Alles ersetzen?'), t('Alles Eigene auf diesem Gerät wird durch die Sicherung ersetzt.'), t('Ersetzen'), true)) return;
            const r = SK.db.importAll(data, mode);
            if (r < 0) return SK.toast(t('Das ist keine Sicherung der Schatzkiste.'));
            SK.look.apply();
            SK.toast(t('Eingespielt: %s Einträge.', r));
            ui.refresh();
        };
        ui.sheet(t('Sicherung'), body);
    };

    SK.about = () => {
        ui.sheet(t('Über Schatzkiste'), h('div', { class: 'form' },
            h('p', { text: t('Schatzkiste ist ein Werkzeugkasten für Beschäftigung, Gedächtnistraining und Gesprächsrunden. Für Senioren, Menschen mit Demenz, Kinder und Familien.') }),
            h('p', { text: t('%s Übungen und %s Einträge sind eingebaut. Rechnen, Zahlenreihen, Uhr, Geld und Suchbilder werden jedes Mal neu erzeugt.', SK.mods().length, SK.fmtNum(SK.countItems())) }),
            h('p', { text: t('Alles Eigene bleibt auf diesem Gerät. Die App setzt keine Cookies für Besucher, zählt niemanden und lädt nichts von fremden Servern. Über Teilnehmende wird nichts gespeichert.') }),
            h('p', { text: t('Als App speichern: im Browser auf Teilen und dann „Zum Home-Bildschirm“ (iPhone, iPad) oder im Menü des Browsers auf „Installieren“. Danach läuft alles auch ohne Netz.') }),
            h('p', { class: 'hint', text: 'Version ' + SK.v + ' · GNU AGPL v3 · github.com/burnersen/schatzkiste' }),
            h('p', { class: 'hint', text: t('Schriften: Atkinson Hyperlegible Next, Lexend, Andika (Fibel), Nunito, alle unter der SIL Open Font License.') })));
    };
})();
