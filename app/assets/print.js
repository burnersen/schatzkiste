/* Schatzkiste – Drucken: Sammlungen suchen, auswählen und als PDF aufs Papier bringen. Ohne fremde Bibliothek.
   Das PDF entsteht in der App selbst (Grundlage ist der PDF-Baukasten aus „Kaufen“). Das Layout wird einmal berechnet und dann
   entweder als PDF geschrieben oder für die Vorschau auf ein Canvas gezeichnet, die Vorschau zeigt also genau das Blatt.
   Damit hängt das Drucken nicht mehr am Druckdialog des Browsers, der als installierte App auf Handy und Tablet oft nichts tut.

   SK.pdf.layout(d) liefert { pages, width, height, draw(ctx, seite), bytes(), lost }.
     d = { docs: [{ name, items: [{ x, a }] }], opt, brand, sol: 'Lösungen', page: (i, n) => Text }
     opt = { form: liste|linien|karten, sol: neben|ende|blatt|rueck|ohne, font: helvetica|times|courier, size: 0.7–2.6, space: 0.5–2,
             cols: 1–3, per: Karten je Seite, land: Querformat, num: Nummern, lines: Schreibzeilen 1–3, newpage: jede Sammlung auf neuer Seite }
   Die Schriften sind die drei, die jedes PDF-Programm mitbringt (Helvetica, Times, Courier), kodiert als WinAnsi. Alles, was es
   dort nicht gibt (Emojis, Pfeile, fremde Schriftzeichen), zeichnet der Browser und es kommt als kleines Bild ins PDF. */
'use strict';
(() => {
    const SK = window.SK, h = SK.h, t = SK.t;

    // Breiten der Zeichen 32 bis 255 in Tausendsteln der Schriftgröße (aus den Adobe-Metriken, WinAnsi). Courier ist überall 600 breit.
    const W = {
        r: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
        b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],
        tr: [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,350,500,350,333,500,444,1000,500,500,333,1000,556,333,889,350,611,350,350,333,333,444,444,350,500,1000,333,980,389,333,722,350,444,722,250,333,500,500,500,500,200,500,333,760,276,500,564,333,760,333,400,564,300,300,333,500,453,250,333,300,310,500,750,750,750,444,722,722,722,722,722,722,889,667,611,611,611,611,333,333,333,333,722,722,722,722,722,722,722,564,722,722,722,722,722,722,556,500,444,444,444,444,444,444,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,564,500,500,500,500,500,500,500,500],
        tb: [250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520,350,500,350,333,500,500,1000,500,500,333,1000,556,333,1000,350,667,350,350,333,333,500,500,350,500,1000,333,1000,389,333,722,350,444,722,250,333,500,500,500,500,220,500,333,747,300,500,570,333,747,333,400,570,300,300,333,556,540,250,333,300,330,500,750,750,750,500,722,722,722,722,722,722,1000,722,667,667,667,667,389,389,389,389,722,722,778,778,778,778,778,570,778,722,722,722,722,722,611,556,500,500,500,500,500,500,722,444,444,444,444,444,278,278,278,278,500,556,500,500,500,500,500,570,500,556,556,556,556,500,556,500],
    };
    const FONTS = {
        helvetica: { r: 'Helvetica', b: 'Helvetica-Bold', wr: 'r', wb: 'b', css: 'Helvetica, Arial, "Liberation Sans", "Nimbus Sans", sans-serif' },
        times: { r: 'Times-Roman', b: 'Times-Bold', wr: 'tr', wb: 'tb', css: '"Times New Roman", Times, "Liberation Serif", "Nimbus Roman", serif' },
        courier: { r: 'Courier', b: 'Courier-Bold', wr: '', wb: '', css: '"Courier New", Courier, "Liberation Mono", "Nimbus Mono PS", monospace' },
    };
    // Zeichen, die WinAnsi zwischen 128 und 159 anders belegt als Unicode
    const WIN = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142,
        '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
    const UNWIN = {};
    for (const ch in WIN) UNWIN[WIN[ch]] = ch;
    const dec = s => s.replace(/[\x80-\x9f]/g, ch => UNWIN[ch.charCodeAt(0)] || '');
    const esc = s => s.replace(/[\\()]/g, '\\$&');
    const f = n => (Math.round(n * 100) / 100).toString();
    const num = (v, lo, hi, d) => (v !== null && v !== '' && isFinite(v) ? Math.min(hi, Math.max(lo, +v)) : d);
    const encChar = ch => { const c = ch.codePointAt(0); return (c >= 32 && c < 127) || (c >= 160 && c < 256) ? ch : WIN[ch] ? String.fromCharCode(WIN[ch]) : ''; };

    const DEF = { form: 'liste', sol: 'neben', font: 'helvetica', size: 1.3, space: 1, cols: 1, per: 8, land: false, num: true, lines: 1, newpage: false, max: 40, order: 'zufall', lvl: 0 };
    const SOLS = { liste: ['neben', 'ende', 'blatt', 'ohne'], linien: ['ende', 'blatt', 'ohne'], karten: ['neben', 'rueck', 'blatt', 'ohne'] };
    const PER = [2, 4, 6, 8, 10, 12];
    /** Einstellungen auf gültige Werte bringen */
    const norm = o => {
        o = Object.assign({}, DEF, o || {});
        if (!SOLS[o.form]) o.form = DEF.form;
        if (!SOLS[o.form].includes(o.sol)) o.sol = o.form === 'linien' ? 'blatt' : 'neben';
        if (!FONTS[o.font]) o.font = DEF.font;
        o.size = num(o.size, .7, 2.6, DEF.size); o.space = num(o.space, .5, 2, 1);
        o.cols = Math.round(num(o.cols, 1, 3, 1)); o.lines = Math.round(num(o.lines, 1, 3, 1));
        o.per = PER.includes(+o.per) ? +o.per : DEF.per;
        o.max = Math.round(num(o.max, 0, 9999, DEF.max)); o.lvl = Math.round(num(o.lvl, 0, 3, 0));
        o.order = o.order === 'reihe' ? 'reihe' : 'zufall';
        o.land = !!o.land; o.num = !!o.num; o.newpage = !!o.newpage;
        return o;
    };

    /* ---------- Zeichen, die es in den PDF-Schriften nicht gibt: der Browser zeichnet sie, ins PDF kommen sie als kleines Bild ---------- */
    const GP = 128, GF = 96, GB = 92;   // Kantenlänge des Bildes, Schriftgröße darin, Lage der Grundlinie von oben (in Pixeln)
    const glyphs = new Map();
    let gctx;
    const canDraw = () => {
        if (gctx === undefined) { try { const c = document.createElement('canvas'); c.width = c.height = GP; gctx = c.getContext && c.getContext('2d') || null; } catch (e) { gctx = null; } }
        return !!gctx;
    };
    const EMO = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
    const glyph = (ch, F, bold) => {
        const emo = EMO.test(ch), key = (emo ? '' : F.css + (bold ? 'b' : '')) + '|' + ch;
        let g = glyphs.get(key);
        if (!g) {
            g = { ch, font: (bold && !emo ? 'bold ' : '') + GF + 'px ' + (emo ? '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' : F.css), w: 1.1, jpg: null };
            gctx.font = g.font;
            g.w = Math.min(1.3, Math.max(.3, gctx.measureText(ch).width / GF)) + (emo ? .08 : 0);
            glyphs.set(key, g);
        }
        return g;
    };
    const glyphJpg = g => {
        if (g.jpg === null) {
            gctx.fillStyle = '#fff'; gctx.fillRect(0, 0, GP, GP);
            gctx.fillStyle = '#000'; gctx.font = g.font; gctx.textAlign = 'center'; gctx.textBaseline = 'alphabetic';
            gctx.fillText(g.ch, GP / 2, GB, GP);
            try { g.jpg = atob(gctx.canvas.toDataURL('image/jpeg', .92).split(',')[1] || ''); } catch (e) { g.jpg = ''; }
        }
        return g.jpg;
    };
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    const graphemes = s => seg ? Array.from(seg.segment(s), x => x.segment) : Array.from(s);

    function layout(d) {
        const o = norm(d.opt), F = FONTS[o.font];
        const PW = o.land ? 841.89 : 595.28, PH = o.land ? 595.28 : 841.89;   // A4 in Punkt (1/72 Zoll)
        let lost = 0;
        const cw = (s, size, bold) => {
            const tab = W[bold ? F.wb : F.wr];
            let w = 0;
            for (let i = 0; i < s.length; i++) w += tab ? tab[s.charCodeAt(i) - 32] || 556 : 600;
            return w * size / 1000;
        };

        /** Text in Wörter zerlegen. Ein Wort ist eine Folge von Stücken: kodierter Text { s } oder gezeichnetes Zeichen { g }. */
        const words = (text, st) => {
            const out = [];
            let parts = [], cur = '';
            const flush = () => { if (cur) { parts.push({ s: cur }); cur = ''; } };
            const end = () => { flush(); if (parts.length) out.push(Object.assign({ parts }, st)); parts = []; };
            for (const gr of graphemes(String(text == null ? '' : text).replace(/[­​﻿]/g, ''))) {
                if (/^\s+$/.test(gr)) { end(); continue; }
                let e = '';
                for (const ch of gr) { const x = encChar(ch); if (!x) { e = null; break; } e += x; }
                if (e !== null) { cur += e; continue; }
                if (canDraw()) { flush(); parts.push({ g: glyph(gr, F, st && st.bold) }); continue; }
                // Ohne Zeichenfläche (nur beim Prüfen ohne Browser): ohne Akzent schreiben, sonst weglassen
                let base = '';
                for (const ch of gr.normalize('NFD').replace(/[̀-ͯ️‍]/g, '')) base += encChar({ 'Ł': 'L', 'ł': 'l', 'Đ': 'D', 'đ': 'd', 'ı': 'i' }[ch] || ch);
                if (base) cur += base; else lost++;
            }
            end();
            return out;
        };
        const ww = (w, size) => w.arrow ? size * 1.15 : w.parts.reduce((a, p) => a + (p.g ? p.g.w * size : cw(p.s, size, w.bold)), 0);
        /** Wörter auf Breite umbrechen: Zeilen aus Wörtern, jede mit ihrer Breite. Zu lange Wörter werden hart geteilt. */
        const wrap = (ws, size, max) => {
            const lines = [], sp = cw(' ', size, false);
            let line = [], lw = 0;
            const push = () => { lines.push({ ws: line, w: lw }); line = []; lw = 0; };
            const queue = ws.slice();
            while (queue.length) {
                let w = queue.shift(), wid = ww(w, size);
                if (wid > max && !w.arrow) {
                    // In einzelne Zeichen zerlegen und so viele nehmen, wie passen
                    const flat = [];
                    for (const p of w.parts) if (p.g) flat.push(p); else for (const ch of p.s) flat.push({ s: ch });
                    if (flat.length > 1) {
                        if (line.length) push();
                        let k = 1;
                        const part = n => Object.assign({}, w, { parts: flat.slice(0, n) });
                        while (k < flat.length && ww(part(k + 1), size) <= max) k++;
                        queue.unshift(Object.assign({}, w, { parts: flat.slice(k) }));
                        w = part(k); wid = ww(w, size);
                    }
                }
                if (line.length && lw + sp + wid > max) push();
                lw += (line.length ? sp : 0) + wid;
                line.push(w);
            }
            if (line.length || !lines.length) push();
            return lines;
        };

        /* ---------- Seiten als Listen von Zeichenbefehlen. y zählt von oben. ----------
           t = Text, i = gezeichnetes Zeichen, l = Linie (dash: gestrichelt), a = Pfeil */
        const pages = [];
        let ops, y = 0, fresh = true;
        const M = o.form === 'karten' ? 30 : 44, MT = 44, MB = 46, bottom = PH - MB;
        const newPage = () => { ops = []; pages.push(ops); y = MT; fresh = true; };
        const text = (x, yy, s, size, bold, g, al) => ops.push({ k: 't', x, y: yy, s, size, bold: !!bold, g: g || 0, al: al || 0 });
        const rule = (x1, y1, x2, y2, w, g, dash) => ops.push({ k: 'l', x1, y1, x2, y2, w, g: g || 0, dash: !!dash });
        /** Eine umbrochene Zeile zeichnen. al: 0 links ab x, 2 mittig um x */
        const drawLine = (ln, x, yy, size, al) => {
            const sp = cw(' ', size, false);
            let cx = al === 2 ? x - ln.w / 2 : x, run = null;
            const flush = () => { if (run) { text(run.x, yy, run.s, size, run.bold, run.g); run = null; } };
            ln.ws.forEach((w, wi) => {
                if (wi) { cx += sp; if (run) { run.s += ' '; } }
                if (w.arrow) { flush(); ops.push({ k: 'a', x: cx, y: yy, size, g: .35 }); cx += ww(w, size); return; }
                for (const p of w.parts) {
                    if (p.g) { flush(); ops.push({ k: 'i', x: cx, y: yy, size, gl: p.g }); cx += p.g.w * size; continue; }
                    if (run && (run.bold !== !!w.bold || run.g !== (w.gray || 0))) flush();
                    if (!run) run = { x: cx, s: '', bold: !!w.bold, g: w.gray || 0 };
                    run.s += p.s; cx += cw(p.s, size, w.bold);
                }
            });
            flush();
        };

        const FS = 12 * o.size, LH = FS * (1.16 + .12 * o.space), GAP = FS * .5 * o.space;
        const TS = Math.min(30, Math.max(15, FS * 1.45));   // Überschrift

        /** Ein Abschnitt: Überschrift über die ganze Breite, darunter die Bausteine in N Spalten. Bricht über Seiten um. */
        const section = (title, blocks, N, brk) => {
            const GUT = 26, CW = (PW - 2 * M - GUT * (N - 1)) / N;
            const tl = title ? wrap(words(title, { bold: true }), TS, PW - 2 * M) : [];
            const th = tl.length ? tl.length * TS * 1.2 + TS * .75 : 0;
            const first = blocks.length ? blocks[0].h : 0;
            if (!pages.length || (brk && !fresh) || (!fresh && y + th + first + (blocks[1] ? blocks[1].h : 0) > bottom)) newPage();
            if (tl.length) {
                tl.forEach((ln, i) => drawLine(ln, M, y + TS * .85 + i * TS * 1.2, TS));
                y += tl.length * TS * 1.2 + TS * .1;
                rule(M, y, PW - M, y, 1.2, 0);
                y += TS * .65;
                fresh = false;
            }
            const fill = (start, colH) => {
                const cols = [];
                let i = start, used = 0;
                for (let c = 0; c < N && i < blocks.length; c++) {
                    let cy = 0;
                    const col = [];
                    while (i < blocks.length) {
                        const b = blocks[i];
                        if ((cy || !fresh) && cy + b.h - b.pad > colH) break;   // auf einem angefangenen Blatt muss auch der erste Baustein einer Spalte passen
                        col.push({ b, y: cy }); cy += b.h; i++;
                    }
                    if (!col.length) break;
                    cols.push(col); used = Math.max(used, cy);
                }
                return { cols, end: i, used };
            };
            for (let i = 0; i < blocks.length;) {
                const colH = bottom - y;
                if (!fresh && blocks[i].h - blocks[i].pad > colH) { newPage(); continue; }
                let p = fill(i, colH);
                if (p.end >= blocks.length && N > 1) {
                    // letzte Seite des Abschnitts: die Spalten etwa gleich hoch machen
                    let lo = 0, hi = colH;
                    while (hi - lo > 1) { const m = (lo + hi) / 2; if (fill(i, m).end >= blocks.length) hi = m; else lo = m; }
                    p = fill(i, hi);
                }
                for (let c = 1; c < p.cols.length; c++) rule(M + c * (CW + GUT) - GUT / 2, y - 2, M + c * (CW + GUT) - GUT / 2, y + p.used - GAP, .5, .78);
                p.cols.forEach((col, ci) => col.forEach(e => e.b.draw(M + ci * (CW + GUT), y + e.y)));
                fresh = false;
                if (p.end === i) break;
                i = p.end;
                if (i < blocks.length) newPage(); else y += p.used + FS * .9;
            }
            return CW;
        };
        const colW = N => (PW - 2 * M - 26 * (N - 1)) / N;

        /** Bausteine einer Liste. rows: [{ n, x, a }], mode: 'x' Aufgaben, 'a' Lösungen */
        const listBlocks = (rows, N, mode, numbered) => {
            const CW = colW(N), NW = numbered ? cw(String(rows.reduce((m, r) => Math.max(m, r.n), 0)) + '. ', FS, false) + FS * .15 : 0;
            const beside = mode === 'x' && o.form === 'liste' && o.sol === 'neben';
            const wl = mode === 'x' && o.form === 'linien' ? o.lines : 0, WH = FS * (1.35 + .35 * o.space);
            const maxH = bottom - MT - TS * 3.5;   // höher darf ein Baustein nicht sein, sonst passt er auf kein Blatt
            return rows.flatMap(r => {
                let ws = words(mode === 'a' ? r.a : r.x);
                if (beside && r.a) ws = ws.concat([{ arrow: true }], words(r.a, { bold: true }));
                if (!ws.length) ws = words('?');
                const lines = wrap(ws, FS, CW - NW);
                const nr = (x, yy) => { if (numbered) text(x + NW - FS * .35, yy + FS * .95, r.n + '.', FS, false, .3, 1); };
                const wline = (x, yy) => rule(x + NW, yy + WH - FS * .25, x + CW, yy + WH - FS * .25, .6, .45);
                const hh = lines.length * LH + wl * WH + GAP;
                if (hh <= maxH) return [{ h: hh, pad: GAP, draw: (x, yy) => {
                    nr(x, yy);
                    lines.forEach((ln, i) => drawLine(ln, x + NW, yy + FS * .95 + i * LH, FS));
                    for (let i = 0; i < wl; i++) wline(x, yy + lines.length * LH + i * WH);
                } }];
                // Sehr langer Eintrag in sehr großer Schrift: zeilenweise, damit er über Spalten und Seiten umbrechen kann
                const parts = lines.map((ln, i) => ({ h: LH, pad: 0, draw: (x, yy) => { if (!i) nr(x, yy); drawLine(ln, x + NW, yy + FS * .95, FS); } }));
                for (let i = 0; i < wl; i++) parts.push({ h: WH, pad: 0, draw: wline });
                parts.push({ h: GAP, pad: GAP, draw: () => {} });
                return parts;
            });
        };

        /** Karten zum Ausschneiden: festes Raster, die Schrift passt sich jeder Karte an. Mit sol = rueck folgt je Seite eine Rückseite. */
        const cards = (name, rows) => {
            const grid = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4] }[o.per];
            const NX = o.land ? grid[1] : grid[0], NY = o.land ? grid[0] : grid[1];
            const top = MT + 6, cardW = (PW - 2 * M) / NX, cardH = (bottom - top) / NY, padX = Math.min(16, cardW * .07), padY = Math.min(14, cardH * .1);
            const head = words(name, {}), numbered = o.num || o.sol === 'blatt';
            /** Text einpassen: größte Schrift, bei der alles in die Karte passt */
            const fit = (main, sub) => {
                // Ein einzelnes Zeichen oder Bildchen darf die Karte ruhig füllen
                const short = main.length === 1 && main[0].parts.length === 1 && (main[0].parts[0].g || main[0].parts[0].s.length <= 2);
                let size = short ? Math.min(72, 40 * o.size) : Math.min(40, 17 * o.size);
                for (;; size *= .93) {
                    const ml = wrap(main, size, cardW - 2 * padX), ss = short ? Math.min(size * .68, 13 * o.size) : size * .68, sl = sub.length ? wrap(sub, ss, cardW - 2 * padX) : [];
                    const lh = size * 1.2, hh = ml.length * lh + (sl.length ? sl.length * ss * 1.25 + size * .45 : 0);
                    const wide = ml.concat(sl).some(l => l.w > cardW - 2 * padX + .5);
                    if ((hh <= cardH - 2 * padY && !wide) || size < 6.5) return { size, ml, ss, sl, lh, hh };
                }
            };
            const face = (r, back) => fit(words(back ? r.a : r.x, { bold: !back }), !back && o.sol === 'neben' && r.a ? words(r.a, { gray: .3 }) : []);
            for (let i = 0; i < rows.length; i += NX * NY) {
                const chunk = rows.slice(i, i + NX * NY);
                for (const back of o.sol === 'rueck' && chunk.some(r => r.a) ? [false, true] : [false]) {
                    newPage(); fresh = false;
                    const hl = wrap(head, 8.5, PW - 2 * M - 120)[0];
                    hl.ws.forEach(w => { w.gray = .45; });
                    drawLine(hl, M, MT - 6, 8.5);
                    if (back) text(PW - M, MT - 6, enc(d.back || 'Rückseite'), 8.5, false, .45, 1);
                    if (!back) {
                        for (let c = 0; c <= NX; c++) rule(M + c * cardW, top, M + c * cardW, top + NY * cardH, .6, .5, true);
                        for (let r = 0; r <= NY; r++) rule(M, top + r * cardH, PW - M, top + r * cardH, .6, .5, true);
                    }
                    chunk.forEach((r, k) => {
                        const cx = k % NX, cy = Math.floor(k / NX), x = M + (back ? NX - 1 - cx : cx) * cardW, yy = top + cy * cardH;
                        if (numbered) text(x + 5, yy + 11, String(r.n), 7.5, false, .5);
                        if (back && !r.a) return;
                        const c = face(r, back);
                        let ty = yy + (cardH - c.hh) / 2 + c.size * .9;
                        c.ml.forEach(ln => { drawLine(ln, x + cardW / 2, ty, c.size, 2); ty += c.lh; });
                        if (c.sl.length) { ty += c.size * .45 - (c.lh - c.ss * 1.25); c.sl.forEach(ln => { drawLine(ln, x + cardW / 2, ty, c.ss, 2); ty += c.ss * 1.25; }); }
                    });
                }
            }
            y = bottom;
        };

        /** Kurzer Text ohne Umbruch (Fußzeile, Hinweise): nur das, was die PDF-Schrift kann */
        function enc(s) { let out = ''; for (const ch of String(s == null ? '' : s)) out += encChar(ch); return out; }

        /* ---------- Aufbau: je Sammlung Aufgaben, je nach Wahl Lösungen direkt dahinter oder gesammelt am Schluss ---------- */
        const docs = (d.docs || []).filter(x => x && x.items && x.items.length).map(x => ({ name: x.name || '', rows: x.items.map((it, i) => ({ n: i + 1, x: it.x, a: it.a || '' })) }));
        const solName = d.sol || 'Lösungen', N = o.form === 'karten' ? 1 : o.cols;
        const numbered = o.num || o.sol === 'ende' || o.sol === 'blatt';
        const solSection = (doc, brk) => {
            const rows = doc.rows.filter(r => r.a);
            if (rows.length) section(solName + ': ' + doc.name, listBlocks(rows, Math.max(N, o.form === 'karten' ? 2 : N), 'a', true), Math.max(N, o.form === 'karten' ? 2 : N), brk);
        };
        docs.forEach((doc, di) => {
            if (o.form === 'karten') cards(doc.name, doc.rows);
            else {
                section(doc.name, listBlocks(doc.rows, N, 'x', numbered), N, o.newpage && di > 0);
                if (o.sol === 'ende') solSection(doc, false);
            }
        });
        if (o.sol === 'blatt') docs.forEach((doc, di) => solSection(doc, di === 0));
        if (!pages.length) newPage();

        // Fußzeile
        const brand = enc(d.brand || '');
        pages.forEach((p, i) => {
            ops = p;
            if (brand) text(M, PH - MB + 24, brand, 8, false, .55);
            const pg = d.page && pages.length > 1 ? enc(d.page(i + 1, pages.length)) : '';
            if (pg) text(PW - M, PH - MB + 24, pg, 8, false, .55, 1);
        });

        const side = s => s * GP / GF, drop = s => s * (GP - GB) / GF;   // Kantenlänge des Bildes und wie weit es unter die Grundlinie reicht
        const arrow = (op, line, head) => {   // Pfeil nach rechts: Strich und Spitze
            const x1 = op.x + op.size * .12, x2 = op.x + op.size * .95, ym = op.y - op.size * .3, a = op.size * .2;
            line(x1, ym, x2, ym); head(x2 - a, ym - a, x2, ym, x2 - a, ym + a);
        };

        /* ---------- Als PDF-Datei ---------- */
        function bytes() {
            const objs = [];
            const add = s => { objs.push(s); return objs.length; };
            const cat = add(''), pagesId = add('');
            const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /' + F.r + ' /Encoding /WinAnsiEncoding >>');
            const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /' + F.b + ' /Encoding /WinAnsiEncoding >>');
            const imgs = new Map();   // gezeichnetes Zeichen → { name, id }
            const img = gl => {
                if (!imgs.has(gl)) {
                    const data = glyphJpg(gl);
                    imgs.set(gl, data ? { name: 'I' + (imgs.size + 1), id: add('<< /Type /XObject /Subtype /Image /Width ' + GP + ' /Height ' + GP + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + data.length + ' >>\nstream\n' + data + '\nendstream') } : null);
                }
                return imgs.get(gl);
            };
            const kids = pages.map(list => {
                const used = new Map(), out = [];
                // Bilder zuerst: ihr weißer Rand darf die Schrift daneben nicht überdecken
                for (const op of list) if (op.k === 'i') {
                    const im = img(op.gl);
                    if (!im) continue;
                    used.set(im.name, im.id);
                    const s = side(op.size);
                    out.push('q ' + f(s) + ' 0 0 ' + f(s) + ' ' + f(op.x + op.gl.w * op.size / 2 - s / 2) + ' ' + f(PH - op.y - drop(op.size)) + ' cm /' + im.name + ' Do Q');
                }
                for (const op of list) {
                    if (op.k === 't') {
                        const w = op.al ? cw(op.s, op.size, op.bold) : 0, x = op.al === 1 ? op.x - w : op.al === 2 ? op.x - w / 2 : op.x;
                        out.push((op.g ? f(op.g) + ' g ' : '') + 'BT /' + (op.bold ? 'F2 ' : 'F1 ') + f(op.size) + ' Tf ' + f(x) + ' ' + f(PH - op.y) + ' Td (' + esc(op.s) + ') Tj ET' + (op.g ? ' 0 g' : ''));
                    } else if (op.k === 'l') {
                        out.push('q ' + f(op.w) + ' w ' + f(op.g) + ' G ' + (op.dash ? '[4 3] 0 d ' : '') + f(op.x1) + ' ' + f(PH - op.y1) + ' m ' + f(op.x2) + ' ' + f(PH - op.y2) + ' l S Q');
                    } else if (op.k === 'a') {
                        let s = 'q ' + f(Math.max(.7, op.size * .07)) + ' w 1 J 1 j ' + f(op.g) + ' G ';
                        arrow(op, (x1, y1, x2, y2) => { s += f(x1) + ' ' + f(PH - y1) + ' m ' + f(x2) + ' ' + f(PH - y2) + ' l S '; },
                            (x1, y1, x2, y2, x3, y3) => { s += f(x1) + ' ' + f(PH - y1) + ' m ' + f(x2) + ' ' + f(PH - y2) + ' l ' + f(x3) + ' ' + f(PH - y3) + ' l S '; });
                        out.push(s + 'Q');
                    }
                }
                const s = out.join('\n');
                const c = add('<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream');
                const xo = used.size ? ' /XObject << ' + [...used].map(([n, id]) => '/' + n + ' ' + id + ' 0 R').join(' ') + ' >>' : '';
                return add('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + f(PW) + ' ' + f(PH) + '] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R >>' + xo + ' >> /Contents ' + c + ' 0 R >>');
            });
            objs[cat - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
            objs[pagesId - 1] = '<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
            const info = add('<< /Title (' + esc(enc(docs.map(x => x.name).join(', ')).slice(0, 200)) + ') /Producer (' + esc(brand || 'Schatzkiste') + ') >>');
            let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
            const offs = objs.map((s, i) => { const at = out.length; out += (i + 1) + ' 0 obj\n' + s + '\nendobj\n'; return at; });
            const xref = out.length;
            out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('');
            out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + cat + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
            const res = new Uint8Array(out.length);
            for (let i = 0; i < out.length; i++) res[i] = out.charCodeAt(i);
            return res;
        }

        /* ---------- Für die Vorschau: Seite i auf ein Canvas zeichnen. Der Kontext muss so skaliert sein, dass 1 Einheit 1 Punkt ist. ---------- */
        function draw(ctx, i) {
            const gray = g => { const v = Math.round(g * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; };
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, PW, PH);
            ctx.textBaseline = 'alphabetic';
            for (const op of pages[i] || []) {
                if (op.k === 't') {
                    ctx.font = (op.bold ? 'bold ' : '') + op.size + 'px ' + F.css;
                    ctx.fillStyle = gray(op.g);
                    ctx.textAlign = op.al === 1 ? 'right' : op.al === 2 ? 'center' : 'left';
                    // auf die Breite aus dem PDF zwingen, damit die Vorschau auch mit einer Ersatzschrift nichts verschiebt
                    ctx.fillText(dec(op.s), op.x, op.y, op.al ? undefined : cw(op.s, op.size, op.bold) * 1.03);
                } else if (op.k === 'i') {
                    ctx.font = op.gl.font.replace(GF + 'px', op.size + 'px');
                    ctx.fillStyle = '#000'; ctx.textAlign = 'center';
                    ctx.fillText(op.gl.ch, op.x + op.gl.w * op.size / 2, op.y, side(op.size));
                } else if (op.k === 'l') {
                    ctx.strokeStyle = gray(op.g); ctx.lineWidth = op.w;
                    if (ctx.setLineDash) ctx.setLineDash(op.dash ? [4, 3] : []);
                    ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2); ctx.stroke();
                    if (ctx.setLineDash) ctx.setLineDash([]);
                } else if (op.k === 'a') {
                    ctx.strokeStyle = gray(op.g); ctx.lineWidth = Math.max(.7, op.size * .07); ctx.lineCap = ctx.lineJoin = 'round';
                    arrow(op, (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
                        (x1, y1, x2, y2, x3, y3) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke(); });
                }
            }
        }
        return { pages: pages.length, width: PW, height: PH, draw, bytes, lost, ops: pages };
    }

    SK.pdf = { layout, norm, DEF, SOLS };

    /* ---------- Was gedruckt wird: die gewählten Sammlungen mit Stufe, Anzahl und Reihenfolge ---------- */
    /** order: Map id → gemischte Reihenfolge der Kennungen. Bleibt stehen, bis neu gemischt wird, damit sich die Vorschau nicht bei jedem Regler ändert. */
    const buildDocs = (ids, o, order) => ids.map(id => {
        const c = SK.col(id);
        if (!c) return null;
        let items = SK.items(id);
        if (o.lvl) { const l = items.filter(it => it.lvl === o.lvl); if (l.length) items = l; }
        if (o.order === 'zufall') {
            let ord = order.get(id);
            if (!ord) { ord = new Map(SK.shuffle(c.items.map(it => it.id)).map((k, i) => [k, i])); order.set(id, ord); }
            items = items.slice().sort((a, b) => (ord.has(a.id) ? ord.get(a.id) : 1e9) - (ord.has(b.id) ? ord.get(b.id) : 1e9));
        }
        if (o.max && items.length > o.max) items = items.slice(0, o.max);
        return { id, name: c.name, items };
    }).filter(d => d && d.items.length);
    const pdfData = (docs, o) => ({ docs, opt: o, brand: 'Schatzkiste', sol: t('Lösungen'), back: t('Rückseite'), page: (i, n) => t('Seite %s von %s', i, n) });

    /** Alle Sammlungen mit Schublade und Suchtext. Die Schublade kommt von der Übung, die aus der Sammlung zieht. */
    const catalog = () => {
        const drawer = new Map(), extra = new Map();
        for (const m of SK.builtinMods || []) for (const id of [].concat(m.src || [], m.srcK || [])) {
            if (!drawer.has(id)) drawer.set(id, m.d);
            extra.set(id, (extra.get(id) || '') + ' ' + t(m.name));
        }
        return SK.colIds().map(id => {
            const c = SK.col(id);
            if (!c || !c.items.length) return null;
            const own = id.startsWith('c:') ? SK.db.get(id) : null;
            const d = own ? (SK.DRAWERS[own.drawer] ? own.drawer : 'wort') : drawer.get(id) || (/^(thema-|leben)/.test(id) ? 'runde' : '');
            return { id, name: c.name, n: c.items.length, d, own: !!own, hay: ' ' + SK.norm(c.name + ' ' + id + ' ' + (extra.get(id) || '') + ' ' + (d ? t(SK.DRAWERS[d].name) : '')) + ' ', deep: null, col: c };
        }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, SK.lang));
    };
    /** Suche: alle Wörter müssen im Namen vorkommen (Wortanfang). Ab drei Buchstaben zählen auch Treffer in den Einträgen. */
    const search = (cat, q, d) => {
        const ws = SK.norm(q).split(' ').filter(Boolean);
        const out = [];
        for (const e of cat) {
            if (d === 'own' ? !e.own : d && e.d !== d) continue;
            if (!ws.length || ws.every(w => e.hay.includes(' ' + w))) { out.push({ e, hits: 0 }); continue; }
            if (ws.join('').length < 3) continue;
            if (e.deep === null) e.deep = e.col.items.map(it => ' ' + SK.norm(it.x + ' ' + it.a) + ' ');
            const hits = e.deep.reduce((n, s) => n + (ws.every(w => s.includes(' ' + w)) ? 1 : 0), 0);
            if (hits) out.push({ e, hits });
        }
        return out.sort((a, b) => (a.hits ? 1 : 0) - (b.hits ? 1 : 0));
    };

    const fileName = docs => ((docs.length === 1 ? docs[0].name : t('Schatzkiste Druck')).replace(/[^\wäöüÄÖÜß\- ]+/g, '').trim() || 'schatzkiste') + ' ' + new Date().toISOString().slice(0, 10) + '.pdf';
    const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } };

    /** Notweg über den Druckdialog des Browsers: dieselbe Auswahl als einfache Seite. Die Druckansicht bleibt stehen, bis das nächste Mal
        gedruckt wird. Manche Browser melden „fertig“, bevor sie die Seite überhaupt gelesen haben, wegräumen wäre dann zu früh. */
    const browserPrint = (docs, o) => {
        const page = h('div', { id: 'print', class: 'print ' + o.form + (o.cols > 1 && o.form !== 'karten' ? ' pc' + o.cols : ''), style: { 'font-size': f(12 * o.size) + 'pt', '--pgap': f(.45 * o.space) + 'em' } });
        const numbered = o.num || o.sol === 'ende' || o.sol === 'blatt';
        const sols = d => d.items.some(it => it.a) ? [h('h2', { text: t('Lösungen') + ': ' + d.name }), h('ol', { class: 'pnum' }, d.items.map((it, i) => it.a ? h('li', { value: i + 1, text: it.a }) : null))] : [];
        docs.forEach((d, di) => {
            page.append(h('h1', { class: di && (o.newpage || o.form === 'karten') ? 'pbreak' : '', text: d.name }));
            if (o.form === 'karten') page.append(h('div', { class: 'pcards' }, d.items.map(it => h('div', { class: 'pcard' }, h('b', { text: it.x }), o.sol === 'neben' && it.a ? h('small', { text: it.a }) : null))));
            else page.append(h('ol', { class: numbered ? 'pnum' : 'pplain' }, d.items.map(it => h('li', {}, h('span', { text: it.x }), o.form === 'liste' && o.sol === 'neben' && it.a ? h('em', { text: '  →  ' + it.a }) : null,
                o.form === 'linien' ? Array.from({ length: o.lines }, () => h('i', { class: 'pline' })) : null))));
            if (o.sol === 'ende') page.append(sols(d));
        });
        if (o.sol === 'blatt' || o.sol === 'rueck') docs.forEach((d, di) => { const s = sols(d); if (s.length) { if (!di) s[0].className = 'pbreak'; page.append(s); } });
        SK.$$('#print').forEach(e => e.remove());
        document.body.append(page);
        const go = () => { try { window.print(); } catch (e) { SK.toast(t('Der Browser lässt das Drucken hier nicht zu. Nimm „PDF speichern“.'), 5000); } };
        const wait = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
        wait.then(() => requestAnimationFrame(() => setTimeout(go, 120)));
    };

    /** Drucken am Rechner: die Seiten des PDF als Bilder an den Druckdialog geben. So kommt genau das Blatt aus der Vorschau heraus. */
    const pagePrint = lay => {
        const page = h('div', { id: 'print', class: 'print pimg' + (lay.width > lay.height ? ' pland' : '') });
        const c = document.createElement('canvas'), sc = 3;
        c.width = Math.round(lay.width * sc); c.height = Math.round(lay.height * sc);
        const ctx = c.getContext('2d'), jobs = [];
        for (let i = 0; i < lay.pages; i++) {
            ctx.setTransform(sc, 0, 0, sc, 0, 0);
            lay.draw(ctx, i);
            const img = h('img', { alt: '' });
            jobs.push(new Promise(res => { img.onload = img.onerror = res; }));
            img.src = c.toDataURL('image/png');
            page.append(img);
        }
        SK.$$('#print').forEach(e => e.remove());
        document.body.append(page);
        Promise.all(jobs).then(() => requestAnimationFrame(() => setTimeout(() => { try { window.print(); } catch (e) { SK.toast(t('Der Browser lässt das Drucken hier nicht zu. Nimm „PDF speichern“.'), 5000); } }, 120)));
    };

    SK.print = {
        buildDocs, catalog, search,
        /** preset: Kennung einer Sammlung, die schon ausgewählt sein soll */
        open: preset => {
            const ui = SK.ui;
            let o = norm(SK.set.print);
            const save = () => { SK.set.print = o; SK.saveSet(); };
            const cat = catalog(), byId = new Map(cat.map(e => [e.id, e]));
            let sel = preset && byId.has(preset) ? [preset] : [], drawer = '', pageNo = 0, lay = null, docs = [];
            const order = new Map();

            /* Auswahl: Suchfeld, Schubladen als Filter, Trefferliste zum Anhaken */
            const q = h('input', { type: 'search', placeholder: t('Sammlung suchen, z. B. Garten, Quiz, Sprichwort'), 'aria-label': t('Sammlung suchen'), autocomplete: 'off' });
            const chosen = h('div', { class: 'chips prsel' }), list = h('div', { class: 'prlist', role: 'group', 'aria-label': t('Sammlungen') }), info = h('p', { class: 'hint prinfo' });
            const used = new Set(cat.map(e => e.d).filter(Boolean));
            const filters = [['', t('Alle')]].concat(Object.entries(SK.DRAWERS).filter(([id]) => used.has(id)).map(([id, d]) => [id, d.e + ' ' + t(d.name)]), cat.some(e => e.own) ? [['own', '⭐ ' + t('Eigenes')]] : []);
            const fchips = h('div', { class: 'chips prfilter' }, filters.map(([id, label]) => h('button', { class: 'chip' + (id === drawer ? ' sel' : ''), type: 'button', 'aria-pressed': String(id === drawer), text: label, onclick: e => {
                drawer = id; SK.$$('.chip', fchips).forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('sel'); e.currentTarget.setAttribute('aria-pressed', 'true'); drawList();
            } })));
            let hits = [];
            const toggle = id => { sel = sel.includes(id) ? sel.filter(x => x !== id) : sel.concat(id); pageNo = 0; drawSel(); drawList(); redraw(); };
            const drawSel = () => {
                chosen.replaceChildren(sel.map(id => h('button', { class: 'chip sel', type: 'button', title: t('Entfernen'), onclick: () => toggle(id) }, byId.get(id).name, h('span', { 'aria-hidden': 'true', text: ' ✕' }))),
                    sel.length > 1 ? h('button', { class: 'chip', type: 'button', text: t('Auswahl leeren'), onclick: () => { sel = []; pageNo = 0; drawSel(); drawList(); redraw(); } }) : null);
                chosen.hidden = !sel.length;
            };
            const drawList = () => {
                hits = search(cat, q.value, drawer);
                const show = hits.slice(0, 80);
                list.replaceChildren(show.map(({ e, hits: n }) => {
                    const on = sel.includes(e.id);
                    return h('button', { class: 'row link prrow' + (on ? ' on' : ''), type: 'button', role: 'checkbox', 'aria-checked': String(on), onclick: () => toggle(e.id) },
                        h('span', { class: 'prbox', 'aria-hidden': 'true', text: on ? '✓' : '' }),
                        h('span', { class: 'tx' }, h('b', { text: e.name }), h('small', { text: t('%s Einträge', e.n) + (e.d ? ' · ' + t(SK.DRAWERS[e.d].name) : '') + (n ? ' · ' + t('%s Treffer im Inhalt', n) : '') })));
                }), !hits.length ? h('p', { class: 'hint', text: t('Nichts gefunden. Vielleicht ein anderes Wort?') }) : null);
                info.textContent = hits.length > show.length ? t('%s Sammlungen gefunden, die ersten %s stehen hier. Tippe weiter, um einzugrenzen.', hits.length, show.length) : t('%s Sammlungen', hits.length);
                allBtn.hidden = !(q.value.trim() || drawer) || hits.length < 2 || hits.length > 40 || hits.every(x => sel.includes(x.e.id));
            };
            const allBtn = ui.btn(t('Alle Treffer auswählen'), () => { for (const x of hits) if (!sel.includes(x.e.id)) sel.push(x.e.id); pageNo = 0; drawSel(); drawList(); redraw(); }, 'small');
            q.addEventListener('input', SK.debounce(drawList, 150));

            /* Vorschau: dasselbe Layout wie im PDF */
            const canvas = h('canvas', { class: 'prpage', role: 'img', 'aria-label': t('Vorschau') });
            const pinfo = h('span', { class: 'prpg' }), empty = h('p', { class: 'hint prempty', text: t('Suche oben eine oder mehrere Sammlungen aus, dann erscheint hier das Blatt.') });
            const prevB = ui.ibtn('prev', t('Vorige Seite'), () => { pageNo--; paint(); }), nextB = ui.ibtn('next', t('Nächste Seite'), () => { pageNo++; paint(); });
            const stage = h('div', { class: 'prstage', title: t('Antippen zum Vergrößern'), onclick: () => { prev.classList.toggle('big'); paint(); } }, canvas);
            const prev = h('div', { class: 'prprev' }, stage, empty, h('div', { class: 'prnav' }, prevB, pinfo, nextB));
            const paint = () => {
                const has = !!(lay && docs.length);
                stage.hidden = !has; empty.hidden = has; prevB.parentElement.hidden = !has;
                if (!has) return;
                pageNo = SK.clamp(pageNo, 0, lay.pages - 1);
                const ctx = canvas.getContext && canvas.getContext('2d');
                if (ctx) {
                    const sc = Math.min(3, Math.max(1.5, (window.devicePixelRatio || 1) * (prev.classList.contains('big') ? 1.6 : 1.1)));
                    canvas.width = Math.round(lay.width * sc); canvas.height = Math.round(lay.height * sc);
                    canvas.classList.toggle('land', lay.width > lay.height);
                    ctx.setTransform(sc, 0, 0, sc, 0, 0);
                    lay.draw(ctx, pageNo);
                }
                const n = docs.reduce((a, d) => a + d.items.length, 0);
                pinfo.textContent = t('Seite %s von %s', pageNo + 1, lay.pages) + ' · ' + t('%s Einträge', SK.fmtNum(n));
                prevB.disabled = pageNo <= 0; nextB.disabled = pageNo >= lay.pages - 1;
            };
            const redraw = SK.debounce(() => {
                docs = buildDocs(sel, o, order);
                try { lay = docs.length ? layout(pdfData(docs, o)) : null; } catch (e) { lay = null; console.error(e); }
                goBtns.forEach(b => { b.disabled = !lay; });
                paint();
            }, 60);

            /* Einstellungen */
            const opts = h('div', { class: 'propts' });
            const set = (patch, rebuild) => { o = norm(Object.assign({}, o, patch)); save(); if (rebuild) drawOpts(); redraw(); };
            const pct = v => Math.round(v * 100) + ' %';
            const SOLT = { neben: o2 => o2.form === 'karten' ? t('auf der Karte') : t('daneben'), ende: () => t('am Ende'), blatt: () => t('eigenes Blatt'), rueck: () => t('Rückseite'), ohne: () => t('ohne') };
            const drawOpts = () => {
                const cnt = h('input', { type: 'number', min: 1, max: 9999, inputmode: 'numeric', value: o.max || '', placeholder: t('alle'), 'aria-label': t('Anzahl je Sammlung'), oninput: () => set({ max: +cnt.value > 0 ? +cnt.value : 0 }) });
                const karten = o.form === 'karten';
                opts.replaceChildren(
                    h('h3', { text: t('Form') }), ui.seg([['liste', t('Liste')], ['linien', t('Zum Ausfüllen')], ['karten', t('Karten')]], o.form, v => set({ form: v }, true)),
                    h('h3', { text: t('Lösungen') }), ui.seg(SOLS[o.form].map(k => [k, SOLT[k](o)]), o.sol, v => set({ sol: v }, true)),
                    o.sol === 'rueck' ? h('p', { class: 'hint', text: o.land ? t('Für beidseitigen Druck: im Druckdialog „an der kurzen Kante wenden“ wählen, dann steht jede Lösung hinter ihrer Karte.') : t('Für beidseitigen Druck: im Druckdialog „an der langen Kante wenden“ wählen, dann steht jede Lösung hinter ihrer Karte.') }) : null,
                    h('h3', { text: t('Wie viele je Sammlung?') }),
                    h('div', { class: 'inline prcount' }, cnt, ui.seg([[20, '20'], [40, '40'], [100, '100'], [0, t('alle')]], o.max, v => { cnt.value = v || ''; set({ max: v }); })),
                    h('h3', { text: t('Reihenfolge') }),
                    h('div', { class: 'inline wrapbtns' }, ui.seg([['zufall', t('gemischt')], ['reihe', t('wie in der Sammlung')]], o.order, v => set({ order: v }, true)),
                        o.order === 'zufall' ? ui.btn('🔀 ' + t('Neu mischen'), () => { order.clear(); redraw(); }) : null),
                    h('h3', { text: t('Stufe') }), ui.seg([[0, t('alle')], [1, t('leicht')], [2, t('mittel')], [3, t('schwer')]], o.lvl, v => set({ lvl: v })),
                    h('h3', { text: t('Blatt') }), ui.seg([[false, t('Hochformat')], [true, t('Querformat')]], o.land, v => set({ land: v }, true)),
                    karten ? [h('h3', { text: t('Karten je Seite') }), ui.seg(PER.map(n => [n, String(n)]), o.per, v => set({ per: v }))]
                        : [h('h3', { text: t('Spalten') }), ui.seg([[1, '1'], [2, '2'], [3, '3']], o.cols, v => set({ cols: v }))],
                    o.form === 'linien' ? [h('h3', { text: t('Schreibzeilen je Eintrag') }), ui.seg([[1, '1'], [2, '2'], [3, '3']], o.lines, v => set({ lines: v }))] : null,
                    h('h3', { text: t('Schrift') }),
                    h('div', { class: 'chips' }, [['helvetica', t('Klar')], ['times', t('Klassisch')], ['courier', t('Schreibmaschine')]].map(([k, name]) => h('button', { class: 'chip' + (o.font === k ? ' sel' : ''), type: 'button', 'aria-pressed': String(o.font === k), text: name, style: { 'font-family': FONTS[k].css }, onclick: () => set({ font: k }, true) }))),
                    ui.range(t('Schriftgröße'), .7, 2.6, .1, o.size, v => set({ size: v }), pct),
                    karten ? null : ui.range(t('Zeilenabstand'), .5, 2, .1, o.space, v => set({ space: v }), pct),
                    ui.check(o.sol === 'ende' || o.sol === 'blatt' ? t('Nummern drucken (für die Lösungen nötig)') : t('Nummern drucken'), o.num || o.sol === 'ende' || o.sol === 'blatt', v => set({ num: v })),
                    karten ? null : ui.check(t('Jede Sammlung auf einem neuen Blatt beginnen'), o.newpage, v => set({ newpage: v })),
                    h('div', { class: 'inline wrapbtns prmore' }, ui.btn(t('Einstellungen zurücksetzen'), () => { o = norm({}); delete SK.set.print; SK.saveSet(); drawOpts(); redraw(); }, 'small'),
                        ui.btn(t('Über den Browser drucken'), () => { if (!docs.length) return SK.toast(t('Erst eine Sammlung auswählen.')); s.close(); browserPrint(docs, o); }, 'small')),
                    h('p', { class: 'hint', text: t('Das PDF sieht auf jedem Gerät gleich aus und lässt sich drucken, teilen oder aufheben. Der Druck über den Browser ist der Notweg, falls ein Gerät kein PDF öffnen mag.') }));
            };

            /* Ausgabe */
            const make = () => {
                if (!lay || !docs.length) { SK.toast(t('Erst eine Sammlung auswählen.')); return null; }
                try { return { bytes: lay.bytes(), name: fileName(docs) }; } catch (e) { console.error(e); SK.toast(t('Das PDF ließ sich nicht erstellen. Nimm den Druck über den Browser.'), 5000); return null; }
            };
            const saveBtn = ui.btn(t('PDF speichern'), () => { const p = make(); if (p) { SK.download(p.name, p.bytes, 'application/pdf'); SK.toast(t('PDF gespeichert: %s', p.name), 4000); } });
            const share = canShareFiles();
            const mainBtn = share ? ui.btn(t('Teilen oder drucken'), async () => {
                const p = make();
                if (!p) return;
                try { await navigator.share({ files: [new File([p.bytes], p.name, { type: 'application/pdf' })], title: docs.map(d => d.name).join(', ').slice(0, 80) }); }
                catch (e) { if (!e || e.name !== 'AbortError') SK.download(p.name, p.bytes, 'application/pdf'); }
            }, 'primary') : ui.btn(t('Drucken'), () => {
                if (!lay || !docs.length) return SK.toast(t('Erst eine Sammlung auswählen.'));
                if (lay.pages > 40) { const p = make(); if (p) { SK.download(p.name, p.bytes, 'application/pdf'); SK.toast(t('Bei so vielen Seiten ist das PDF der bessere Weg. Es wurde gespeichert, öffne es zum Drucken.'), 7000); } return; }
                s.close(); pagePrint(lay);
            }, 'primary');
            const goBtns = [saveBtn, mainBtn];

            const body = h('div', { class: 'prwrap' },
                h('div', { class: 'prleft' },
                    h('h3', { text: t('Was soll aufs Blatt?') }), chosen, q, fchips, h('div', { class: 'inline prtools' }, info, allBtn), list,
                    opts),
                prev);
            drawSel(); drawList(); drawOpts();
            const s = ui.sheet(t('Drucken'), body, { wide: true, focus: !preset, foot: goBtns });
            s.panel.classList.add('prsheet');
            redraw();
        },
    };
})();
