/* Schatzkiste – Aussehen: Farbwelten für hell und dunkel, eigene Farben mit Farbmischer, Schrift und Größe.
   Übernommen aus Kaufen: Jede Farbwelt besteht aus vier Grundfarben (Hintergrund, Kacheln, Schrift, Akzent). Alles Weitere wird
   daraus gerechnet, und jede Schrift wird so nachgeregelt, dass sie auf ihrem Untergrund gut lesbar bleibt:
   Text mindestens 7 : 1, Nebentext und Akzent mindestens 4,5 : 1. Das gilt auch für selbst gemischte Farben. */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h;

    /* Farben rechnen */
    const hex2rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
    const rgb2hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
    const mix = (a, b, f) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * f)); };
    const lum = x => { const [r, g, b] = hex2rgb(x).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const hsl2hex = ([hh, s, l]) => {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => { const k = (n + hh / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
        return rgb2hex([f(0), f(8), f(4)]);
    };
    const hex2hsl = x => {
        const [r, g, b] = hex2rgb(x).map(v => v / 255);
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
        let hh = 0;
        if (d) hh = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
        return [Math.round(hh), Math.round((d ? d / (1 - Math.abs(2 * l - 1)) : 0) * 100), Math.round(l * 100)];
    };
    const isHex = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
    const textOn = c => contrast(c, '#ffffff') >= contrast(c, '#101418') ? '#ffffff' : '#101418';
    /** Eine Schriftfarbe lesbar halten: Farbton und Sättigung bleiben, nur die Helligkeit rückt so wenig wie nötig, bis der Kontrast zu allen Untergründen reicht */
    const readableOn = (x, under, min) => {
        const mc = y => Math.min(...under.map(u => contrast(y, u)));
        if (mc(x) >= min) return x;
        const [hh, s, l] = hex2hsl(x);
        let best = x;
        for (let d = 1; d <= 100; d++) for (const nl of [l + d, l - d]) {
            if (nl < 0 || nl > 100) continue;
            const y = hsl2hex([hh, s, nl]);
            if (mc(y) >= min) return y;
            if (mc(y) > mc(best)) best = y;
        }
        return mc('#ffffff') > mc(best) ? '#ffffff' : mc('#000000') > mc(best) ? '#000000' : best;
    };
    SK.color = { contrast, mix, lum, readableOn, hsl2hex, hex2hsl, textOn, isHex };

    /* Die fertigen Farbwelten: [Hintergrund, Kacheln, Schrift, Akzent] */
    const PALS = {
        light: {
            tuerkis: ['Türkis', '#f3f6f5', '#ffffff', '#13201d', '#0f766e'],
            ozean: ['Ozean', '#f2f5fa', '#ffffff', '#131c2b', '#2563eb'],
            sand: ['Sand', '#f8f4ee', '#fffdfa', '#2a211a', '#c2410c'],
            beere: ['Beere', '#f9f3f6', '#ffffff', '#261a22', '#9d2463'],
            graphit: ['Graphit', '#f4f4f5', '#ffffff', '#18181b', '#27272a'],
            papier: ['Schwarz auf Weiß', '#ffffff', '#ffffff', '#000000', '#000000'],
            creme: ['Schwarz auf Creme', '#fbf3d5', '#fffbea', '#000000', '#7a3b00'],
        },
        dark: {
            lagune: ['Lagune', '#0f1720', '#18232e', '#e7eef3', '#2dd4bf'],
            mitternacht: ['Mitternacht', '#0d1322', '#161f33', '#e6ebf5', '#7aa7ff'],
            glut: ['Glut', '#17120e', '#221b15', '#f1e9e0', '#fb923c'],
            aubergine: ['Aubergine', '#150f1a', '#201828', '#efe7f3', '#f08bd0'],
            schwarz: ['Weiß auf Schwarz', '#000000', '#111113', '#ffffff', '#ffffff'],
            gelb: ['Gelb auf Schwarz', '#000000', '#0c0c00', '#ffe600', '#ffe600'],
        },
    };
    const FONTS = {
        atkinson: ['Atkinson Hyperlegible', '"Schatzkiste Null", "Atkinson Hyperlegible Next", system-ui, sans-serif'],
        lexend: ['Lexend', '"Lexend", system-ui, sans-serif'],
        fibel: ['Fibel', '"Schatzkiste Fibel", system-ui, sans-serif'],
        nunito: ['Nunito', '"Nunito", system-ui, sans-serif'],
        system: ['Schrift des Geräts', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
    };
    const BIG = [1, 1.2, 1.45];
    const DEF = { mode: 'auto', light: 'tuerkis', dark: 'lagune', font: 'atkinson', size: 1, big: 0, weight: 500, caps: false, stage: 1 };
    const lk = () => Object.assign({}, DEF, SK.set.look || {});
    const setLk = p => { SK.set.look = Object.assign(lk(), p); SK.saveSet(); apply(); };
    const darkMq = matchMedia('(prefers-color-scheme: dark)');

    const cols = (mode, a) => {
        const id = a[mode];
        if (id === 'eigen') { const c = a[mode === 'dark' ? 'cd' : 'cl']; if (c && ['bg', 'card', 'text', 'acc'].every(k => isHex(c[k]))) return c; }
        const p = PALS[mode][id] || PALS[mode][DEF[mode]];
        return { bg: p[1], card: p[2], text: p[3], acc: p[4] };
    };

    /** Aus den vier Grundfarben alle Farben der Oberfläche, jede Schrift auf ihrem Untergrund lesbar */
    const derive = c => {
        const dark = lum(c.bg) < .2;
        const textBg = readableOn(c.text, [c.bg], 7), textCard = readableOn(c.text, [c.card], 7);
        const mut = mix(c.text, c.bg, .35);
        const accText = readableOn(textOn(c.acc), [c.acc], 4.5);
        const soft = mix(c.acc, c.card, .86);
        return {
            '--bg': c.bg, '--card': c.card, '--text': textBg, '--text-bg': textBg, '--text-card': textCard,
            '--mut': readableOn(mut, [c.bg], 4.5), '--mut-bg': readableOn(mut, [c.bg], 4.5), '--mut-card': readableOn(mut, [c.card], 4.5),
            '--line': mix(c.text, c.bg, dark ? .72 : .8), '--acc': c.acc, '--acc-text': accText, '--acc-soft': soft,
            '--acc-ink': readableOn(c.acc, [c.card, c.bg, soft], 4.5), '--soft-text': readableOn(c.text, [soft], 7),
            '--danger': readableOn(dark ? '#ff8a7a' : '#b42318', [c.card, c.bg], 4.5), '--ok': readableOn(dark ? '#5fd38a' : '#18794e', [c.card, c.bg], 4.5),
            '--shadow': dark ? 'none' : '0 1px 2px rgba(0,0,0,.08), 0 4px 14px rgba(0,0,0,.06)', 'color-scheme': dark ? 'dark' : 'light',
            '--tile-l': dark ? '24%' : '90%', '--tile-s': dark ? '38%' : '62%', '--band-l': dark ? '66%' : '36%',
        };
    };

    const apply = () => {
        const a = lk(), root = document.documentElement;
        const mode = a.mode === 'auto' ? (darkMq.matches ? 'dark' : 'light') : a.mode;
        const side = m => ({ vars: derive(cols(m, a)), tc: cols(m, a).bg });
        const paint = { mode: a.mode, light: side('light'), dark: side('dark') };
        root.dataset.theme = mode;
        for (const k in paint[mode].vars) root.style.setProperty(k, paint[mode].vars[k]);
        const f = FONTS[a.font] || FONTS.atkinson;
        paint.font = { '--font': f[1], '--scale': String(SK.clamp(+a.size || 1, .85, 1.5) * BIG[a.big] || 1), '--fw': String(a.weight), '--stage': String(SK.clamp(+a.stage || 1, .5, 1)) };
        for (const k in paint.font) root.style.setProperty(k, paint.font[k]);
        if (a.caps) root.dataset.caps = '1'; else delete root.dataset.caps;
        paint.caps = !!a.caps;
        const meta = SK.$('meta[name=theme-color]');
        if (meta) meta.content = paint[mode].tc;
        SK.ls.set('paint', paint);
        window.dispatchEvent(new Event('sk-look'));
    };
    darkMq.addEventListener('change', apply);

    /* ---------- Fenster „Farben und Schrift“ ---------- */
    const swatch = (mode, id, name, c, sel, onpick) => {
        const v = derive(c);
        const b = h('button', { class: 'swatch' + (sel ? ' sel' : ''), type: 'button', onclick: onpick, 'aria-pressed': String(sel) },
            h('span', { class: 'sw-card' }, h('b', { text: 'Aa' }), h('i', {})), h('span', { class: 'sw-name', text: t(name) }));
        for (const k of ['--bg', '--card', '--text-card', '--text-bg', '--acc', '--line']) b.style.setProperty(k, v[k]);
        return b;
    };
    const PARTS = [['bg', 'Hintergrund'], ['card', 'Kacheln und Karten'], ['text', 'Schrift'], ['acc', 'Akzent (Knöpfe)']];

    const open = () => {
        const body = h('div', { class: 'form' });
        const draw = () => {
            const a = lk();
            const mode = a.mode === 'auto' ? (darkMq.matches ? 'dark' : 'light') : a.mode;
            body.replaceChildren();
            body.append(
                h('h3', { text: t('Hell oder dunkel') }),
                SK.ui.seg([['auto', t('Wie das Gerät')], ['light', t('Hell')], ['dark', t('Dunkel')]], a.mode, v => { setLk({ mode: v }); draw(); }),
            );
            for (const m of ['light', 'dark']) {
                body.append(h('h3', { text: m === 'light' ? t('Farbwelt für hell') : t('Farbwelt für dunkel') }));
                const row = h('div', { class: 'swatches' });
                for (const id in PALS[m]) { const p = PALS[m][id]; row.append(swatch(m, id, p[0], { bg: p[1], card: p[2], text: p[3], acc: p[4] }, a[m] === id, () => { setLk({ [m]: id }); draw(); })); }
                const ck = m === 'dark' ? 'cd' : 'cl';
                const own = a[ck] || cols(m, Object.assign({}, a, { [m]: a[m] === 'eigen' ? DEF[m] : a[m] }));
                row.append(swatch(m, 'eigen', 'Eigene Farben', own, a[m] === 'eigen', () => { setLk({ [m]: 'eigen', [ck]: Object.assign({}, own) }); draw(); }));
                body.append(row);
                if (a[m] === 'eigen') {
                    const mixer = h('div', { class: 'mixer' });
                    for (const [k, name] of PARTS) {
                        const inp = h('input', { type: 'color', value: own[k], 'aria-label': t(name), oninput: () => { const c = Object.assign({}, lk()[ck] || own, { [k]: inp.value }); setLk({ [ck]: c }); note(); } });
                        mixer.append(h('label', { class: 'mixrow' }, h('span', { text: t(name) }), inp));
                    }
                    const info = h('p', { class: 'hint' });
                    const note = () => {
                        const c = lk()[ck] || own, d = derive(c);
                        const moved = d['--text-card'].toLowerCase() !== c.text.toLowerCase() || d['--text-bg'].toLowerCase() !== c.text.toLowerCase();
                        info.textContent = t('Kontrast Schrift auf Kacheln: %s : 1.', contrast(d['--text-card'], c.card).toFixed(1)) + ' ' + (moved ? t('Die Schrift wurde nachgeregelt, damit sie gut lesbar bleibt.') : '');
                    };
                    note();
                    body.append(mixer, info);
                }
            }
            const fontRow = h('div', { class: 'chips' });
            for (const id in FONTS) { const b = h('button', { class: 'chip' + (a.font === id ? ' sel' : ''), type: 'button', text: t(FONTS[id][0]), onclick: () => { setLk({ font: id }); draw(); } }); b.style.fontFamily = FONTS[id][1]; fontRow.append(b); }
            body.append(
                h('h3', { text: t('Schrift') }), fontRow,
                h('h3', { text: t('Großschrift') }),
                SK.ui.seg([[0, t('Normal')], [1, t('Groß')], [2, t('Sehr groß')]], a.big, v => { setLk({ big: v }); draw(); }),
                SK.ui.range(t('Feineinstellung der Größe'), .85, 1.5, .05, a.size, v => setLk({ size: v }), v => Math.round(v * 100) + ' %'),
                SK.ui.range(t('Schriftstärke'), 400, 800, 50, a.weight, v => setLk({ weight: v }), v => v <= 450 ? t('normal') : v <= 600 ? t('kräftig') : t('fett')),
                SK.ui.range(t('Größe der Inhalte in den Übungen'), .5, 1, .05, a.stage, v => setLk({ stage: v }), v => Math.round(v * 100) + ' %'),
                SK.ui.check(t('Alles in GROSSBUCHSTABEN'), a.caps, v => setLk({ caps: v })),
                h('p', { class: 'hint', text: t('Jede Schrift wird automatisch so nachgeregelt, dass sie auf ihrem Untergrund gut lesbar ist.') }),
                h('button', { class: 'btn', type: 'button', text: t('Alles zurück auf Anfang'), onclick: () => { delete SK.set.look; SK.saveSet(); apply(); draw(); } }),
            );
        };
        draw();
        SK.ui.sheet(t('Farben und Schrift'), body);
    };

    SK.look = { apply, open, get: lk, set: setLk, derive, PALS, FONTS };
})();
