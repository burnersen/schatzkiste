/* Schatzkiste – läuft vor dem ersten Bild: setzt das zuletzt auf diesem Gerät benutzte Aussehen (Farben, Schrift, Größe),
   damit beim Start nichts in den Standardfarben aufblitzt. Den Merkzettel dazu schreibt look.js (SK.look.apply). */
(() => {
    try {
        const p = JSON.parse(localStorage.getItem('sk_paint'));
        if (!p) return;
        const mode = p.mode === 'light' || p.mode === 'dark' ? p.mode : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const root = document.documentElement, d = p[mode] || {};
        root.dataset.theme = mode;
        for (const k in d.vars || {}) root.style.setProperty(k, String(d.vars[k]));
        for (const k in p.font || {}) root.style.setProperty(k, String(p.font[k]));
        if (p.caps) root.dataset.caps = '1';
        const meta = document.querySelector('meta[name=theme-color]');
        if (meta && d.tc) meta.content = String(d.tc);
    } catch (e) {}
})();
