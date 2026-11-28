/* Schatzkiste – Grundlagen: Namensraum SK, Übersetzung, Bausteine für die Seite, Zufall, kleine Helfer.
   Alle Texte der Bedienung laufen durch SK.t(). Der deutsche Text ist der Schlüssel, eine Sprachdatei i18n-xx.js liefert die Übersetzung. */
'use strict';
(() => {
    const SK = window.SK = {};
    const root = document.documentElement;
    SK.v = root.dataset.v || '';
    SK.offline = !!root.dataset.offline;
    SK.contentUrls = JSON.parse(root.dataset.content || '{}');
    SK.uiLangs = JSON.parse(root.dataset.langs || '["de"]');
    SK.lang = 'de';

    SK.t = (s, ...a) => {
        const d = (window.SK_I18N || {})[SK.lang];
        let r = (d && d[s]) || s, i = 0;
        return a.length ? r.replace(/%s/g, () => a[i++]) : r;
    };
    /** Sprachabhängiges, das nicht in den Code gehört. Eine Sprachdatei kann es unter _alphabet usw. überschreiben. */
    SK.loc = k => {
        const d = (window.SK_I18N || {})[SK.lang] || {};
        const de = { _alphabet: 'ABCDEFGHIJKLMNOPRSTUVWZ', _alphabetFull: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', _vowels: 'AEIOU', _locale: 'de-DE', _money: '€' };
        return d[k] || de[k];
    };

    /* append und replaceChildren nehmen hier auch Listen und überspringen Leeres (null, false). So lassen sich Seiten in einem Zug
       zusammensetzen, mit Teilen, die es nur manchmal gibt. */
    for (const fn of ['append', 'replaceChildren', 'prepend']) {
        const orig = Element.prototype[fn];
        Element.prototype[fn] = function (...kids) { return orig.apply(this, kids.flat(9).filter(c => c != null && c !== false && c !== '')); };
    }

    SK.$ = (s, el) => (el || document).querySelector(s);
    SK.$$ = (s, el) => [...(el || document).querySelectorAll(s)];

    /** Element bauen: SK.h('button', { class: 'btn', onclick: f }, 'Text', kind) */
    SK.h = (tag, attrs, ...kids) => {
        const e = document.createElement(tag);
        for (const k in attrs || {}) {
            const v = attrs[k];
            if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k === 'data') for (const d in v) e.dataset[d] = v[d];
            else if (k === 'style') for (const d in v) e.style.setProperty(d, v[d]);
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else if (k === 'value') e.value = v;
            else if (k === 'checked' || k === 'disabled' || k === 'hidden' || k === 'selected') e[k] = !!v;
            else e.setAttribute(k, v === true ? '' : v);
        }
        const add = c => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else e.append(c.nodeType ? c : String(c)); };
        kids.forEach(add);
        return e;
    };

    /** Fairer Zufall aus dem Zufallsgenerator des Geräts: ganze Zahl von 0 bis n-1 */
    SK.rnd = n => {
        if (n <= 1) return 0;
        const max = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
        do crypto.getRandomValues(a); while (a[0] >= max);
        return a[0] % n;
    };
    SK.between = (a, b) => a + SK.rnd(b - a + 1);
    SK.pick = arr => arr[SK.rnd(arr.length)];
    SK.shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = SK.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    SK.sample = (arr, n) => SK.shuffle(arr).slice(0, n);
    SK.uid = () => { const a = new Uint8Array(9); crypto.getRandomValues(a); return [...a].map(x => (x % 36).toString(36)).join(''); };

    /** Text vergleichbar machen: klein, ohne Satzzeichen und Lückenpunkte. Für Suche und zum Erkennen von Doppelten. */
    SK.norm = s => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    /** Kurze, feste Kennung für einen Text (FNV-1a) */
    SK.hash = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(36); };

    let toastT = 0;
    SK.toast = (msg, ms) => {
        const e = SK.$('#toast');
        if (!e) return;
        e.textContent = msg; e.hidden = false;
        clearTimeout(toastT);
        toastT = setTimeout(() => { e.hidden = true; }, ms || 2600);
    };
    SK.say = msg => { const l = SK.$('#live'); if (l) l.textContent = msg; };

    SK.debounce = (f, ms) => { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
    SK.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    SK.fmtNum = n => Number(n).toLocaleString(SK.loc('_locale'));
    SK.money = n => Number(n).toLocaleString(SK.loc('_locale'), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + SK.loc('_money');

    /** Datei zum Speichern anbieten */
    SK.download = (name, text, type) => {
        const a = SK.h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'application/json' })), download: name });
        document.body.append(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
    /** Datei vom Gerät lesen, liefert den Text */
    SK.pickFile = accept => new Promise(res => {
        const i = SK.h('input', { type: 'file', accept: accept || '.json,.txt', hidden: true });
        i.addEventListener('change', () => { const f = i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsText(f); i.remove(); });
        document.body.append(i); i.click();
    });
})();
