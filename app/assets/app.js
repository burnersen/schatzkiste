/* Schatzkiste – Start: Sprache festlegen, Speicher und Inhalte laden, Aussehen setzen, Service Worker anmelden, erste Seite zeigen. */
'use strict';
(async () => {
    const SK = window.SK;
    const want = SK.set.lang || (navigator.language || 'de').slice(0, 2).toLowerCase();
    const hasContent = l => SK.offline ? !!document.getElementById('sk-content-' + l) : !!SK.contentUrls[l];
    SK.lang = SK.uiLangs.includes(want) && hasContent(want) ? want : 'de';
    document.documentElement.lang = SK.lang;
    SK.look.apply();
    await SK.db.load();
    await SK.loadContent(SK.lang);
    SK.ui.start();
    SK.sync.start();
    if (!SK.offline && 'serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('?action=sw', { scope: './' }).then(reg => {
            reg.addEventListener('updatefound', () => {
                const w = reg.installing;
                if (w && navigator.serviceWorker.controller) w.addEventListener('statechange', () => { if (w.state === 'activated') SK.toast(SK.t('Neue Version geladen. Beim nächsten Öffnen ist sie da.'), 5000); });
            });
        }).catch(() => {});
    }
})();
