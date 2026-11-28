/* Schatzkiste – Konto und Abgleich. Die App braucht kein Konto. Wer eins hat (der erste Benutzer ist Administrator und legt die weiteren an),
   bekommt zwei Dinge dazu: Das Eigene wandert zwischen den eigenen Geräten mit, und die Inhalte des Hauses kommen aufs Gerät.
   Abgeglichen wird je Eintrag: der neuere Stand gewinnt. Ohne Netz läuft alles weiter und wird später nachgeholt. */
'use strict';
(() => {
    const SK = window.SK, t = SK.t, h = SK.h, ui = SK.ui, db = SK.db;
    const S = SK.sync = { me: null, setup: false, state: 'off', err: '' };
    let csrf = '', busy = false, again = false;

    const api = async (what, data) => {
        const r = await fetch('?action=api', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-SK': '1', 'X-SK-CSRF': csrf }, body: JSON.stringify(Object.assign({ do: what }, data || {})) });
        let j = null; try { j = await r.json(); } catch (e) {}
        if (!r.ok || !j) { const e = new Error(t((j && j.error) || 'Der Server antwortet nicht.')); e.status = r.status; throw e; }
        return j;
    };

    S.canHouse = () => !!(S.me && S.me.editor);
    S.label = () => SK.offline ? t('In dieser Fassung ohne Server nicht möglich') : S.me ? t('Angemeldet als %s', S.me.name) : t('Ohne Konto, alles bleibt auf diesem Gerät');
    S.badge = () => { const e = SK.$('#net'); if (!e) return; e.hidden = !S.me; e.textContent = S.state === 'err' ? '⚠️' : S.state === 'busy' ? '🔄' : '☁️'; e.title = S.state === 'err' ? S.err : t('Angemeldet als %s', S.me ? S.me.name : ''); };

    /** Stand des Kontos vom Server holen */
    S.check = async () => {
        if (SK.offline) return;
        try {
            const j = await api('state');
            S.setup = j.setup; S.me = j.me; csrf = j.me ? j.me.csrf : ''; S.upd = j.upd || '';
            if (S.upd && SK.ls.get('updSeen', '') !== S.upd) { SK.ls.set('updSeen', S.upd); SK.toast(t('Schatzkiste %s ist da: Menü → Update', S.upd), 6000); }
            SK.ls.set('acct', !!j.me);
            if (!j.me && (db.meta.rev || db.meta.hrev || Object.keys(db.house).length)) leave(true);
        } catch (e) { /* kein Netz: bleibt, wie es war */ }
        S.badge();
    };
    /** Abmelden oder Konto weg: die Inhalte des Hauses verschwinden vom Gerät, das Eigene bleibt (oder geht auf Wunsch auch) */
    const leave = keep => {
        db.house = {}; db.meta.rev = 0; db.meta.hrev = 0; db.meta.hdirty = false; db.meta.dirty = true;
        if (!keep) db.user = {};
        db.save('user', 'house', 'meta'); db.changed('house');
    };

    S.run = async () => {
        if (!S.me || SK.offline) return;
        if (busy) { again = true; return; }
        busy = true; S.state = 'busy'; S.badge();
        try {
            for (let round = 0; round < 4; round++) {
                const send = { rev: db.meta.rev, hrev: db.meta.hrev };
                const sentUser = db.meta.dirty, sentHouse = db.meta.hdirty && S.canHouse();
                const stampU = JSON.stringify(db.user).length, stampH = JSON.stringify(db.house).length;
                if (sentUser) send.doc = db.prune(db.user);
                if (sentHouse) send.hdoc = db.prune(db.house);
                const r = await api('sync', send);
                if (S.me) S.me.editor = !!r.editor;
                let more = false;
                if (r.doc) { const [m, mine] = db.merge(db.user, r.doc); db.user = m; db.meta.rev = r.rev; db.meta.dirty = mine; more = more || mine; db.changed('user'); }
                else if (r.rev) { db.meta.rev = r.rev; if (JSON.stringify(db.user).length === stampU) db.meta.dirty = false; else more = true; }
                if (r.hdoc) {
                    if (S.canHouse() && db.meta.hdirty) { const [m, mine] = db.merge(db.house, r.hdoc); db.house = m; db.meta.hdirty = mine; more = more || mine; }
                    else { db.house = r.hdoc; db.meta.hdirty = false; }
                    db.meta.hrev = r.hrev; db.changed('house');
                } else if (r.hrev) { db.meta.hrev = r.hrev; if (JSON.stringify(db.house).length === stampH) db.meta.hdirty = false; else more = true; }
                db.save('user', 'house', 'meta');
                if (!more) break;
            }
            S.state = 'ok'; S.err = ''; db.meta.last = Date.now();
        } catch (e) {
            S.state = 'err'; S.err = e.message;
            if (e.status === 401) { S.me = null; SK.ls.set('acct', false); leave(true); }
        }
        busy = false; S.badge();
        if (again) { again = false; S.run(); }
    };
    S.soon = SK.debounce(() => S.run(), 2500);

    /* ---------- Fenster ---------- */
    const pass = (label, auto) => h('input', { type: 'password', autocomplete: auto || 'current-password', maxlength: 200, 'aria-label': label });
    S.open = async () => {
        if (SK.offline) return ui.sheet(t('Konto und Abgleich'), h('p', { text: t('Diese Fassung läuft ohne Server, alles bleibt auf diesem Gerät. Zum Mitnehmen auf ein anderes Gerät gibt es die Sicherung als Datei.') }));
        await S.check();
        const body = h('div', { class: 'form' });
        const s = ui.sheet(t('Konto und Abgleich'), body, { wide: !!(S.me && S.me.admin) });
        const err = h('p', { class: 'error', hidden: true });
        const fail = e => { err.textContent = e.message; err.hidden = false; };
        const reopen = () => { s.close(); S.open(); };

        if (!S.me) {
            const name = h('input', { type: 'text', autocomplete: 'username', maxlength: 30, autocapitalize: 'none' }), p1 = pass(t('Passwort'), S.setup ? 'new-password' : 'current-password'), p2 = pass(t('Passwort wiederholen'), 'new-password');
            const submit = async () => {
                err.hidden = true;
                try {
                    if (S.setup) await api('setup', { name: name.value, pass: p1.value, pass2: p2.value }); else await api('login', { name: name.value, pass: p1.value });
                    await S.check(); db.meta.dirty = true; await S.run(); ui.refresh();
                    SK.toast(t('Angemeldet als %s', S.me ? S.me.name : ''));
                } catch (e) { fail(e); }
            };
            [name, p1, p2].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); }));
            body.append(
                h('p', { text: S.setup ? t('Auf diesem Server gibt es noch kein Konto. Das erste Konto wird Administrator und legt danach alle weiteren an.') : t('Mit einem Konto wandert alles Eigene zwischen deinen Geräten mit, und die Inhalte des Hauses kommen dazu. Konten legt der Administrator an.') }),
                h('p', { class: 'hint', text: t('Ohne Konto läuft die App ganz normal weiter, nur eben auf diesem Gerät allein.') }),
                ui.field(t('Name'), name), ui.field(t('Passwort'), p1, S.setup ? t('Mindestens 8 Zeichen.') : ''), S.setup ? ui.field(t('Passwort wiederholen'), p2) : null, err,
                ui.btn(S.setup ? t('Konto anlegen') : t('Anmelden'), submit, 'primary'));
            return;
        }
        body.append(
            h('p', {}, h('b', { text: t('Angemeldet als %s', S.me.name) }), S.me.admin ? ' · ' + t('Administrator') : S.me.editor ? ' · ' + t('darf die Inhalte des Hauses pflegen') : ''),
            h('p', { class: 'hint', text: S.state === 'err' ? t('Der letzte Abgleich ging nicht: %s', S.err) : db.meta.last ? t('Zuletzt abgeglichen: %s', new Date(db.meta.last).toLocaleString(SK.loc('_locale'))) : t('Noch nicht abgeglichen.') }),
            h('p', { class: 'hint', text: t('Inhalte des Hauses auf diesem Gerät: %s', Object.values(db.house).filter(r => !r.del).length) }), err,
            h('div', { class: 'inline wrapbtns' }, ui.btn(t('Jetzt abgleichen'), async () => { await S.run(); reopen(); }, 'primary'),
                ui.btn(t('Passwort ändern'), async () => {
                    const o = pass(t('Bisheriges Passwort')), n = pass(t('Neues Passwort'), 'new-password');
                    const d = ui.sheet(t('Passwort ändern'), h('div', { class: 'form' }, ui.field(t('Bisheriges Passwort'), o), ui.field(t('Neues Passwort'), n, t('Mindestens 8 Zeichen.'))), { foot: [ui.btn(t('Speichern'), async () => { try { await api('me_pass', { old: o.value, pass: n.value }); d.close(); SK.toast(t('Das Passwort ist geändert.')); } catch (e) { SK.toast(e.message, 5000); } }, 'primary')] });
                }),
                ui.btn(t('Abmelden'), async () => {
                    const keep = await ui.confirm(t('Abmelden'), t('Soll das Eigene auf diesem Gerät bleiben? Die Inhalte des Hauses verschwinden in jedem Fall vom Gerät.'), t('Ja, behalten'));
                    try { await S.run(); await api('logout'); } catch (e) {}
                    S.me = null; csrf = ''; SK.ls.set('acct', false); leave(keep); s.close(); ui.refresh();
                })));
        if (!S.me.admin) return;

        /* Konten verwalten */
        const list = h('div', { class: 'elist' });
        const draw = users => list.replaceChildren(...users.map(u => h('div', { class: 'row' },
            h('div', { class: 'tx' }, h('b', { text: u.name }), h('small', { text: u.admin ? t('Administrator') : u.editor ? t('darf die Inhalte des Hauses pflegen') : t('Mitarbeiterin oder Mitarbeiter') })),
            u.admin ? null : ui.btn(u.editor ? t('Pflege entziehen') : t('Pflege erlauben'), async () => { try { draw((await api('user_set', { id: u.id, editor: !u.editor })).users); } catch (e) { fail(e); } }),
            ui.btn(t('Neues Passwort'), async () => { const v = await ui.prompt(t('Neues Passwort für %s', u.name), t('Passwort (mindestens 8 Zeichen)'), ''); if (v) try { await api('user_set', { id: u.id, pass: v }); SK.toast(t('Das Passwort ist geändert.')); } catch (e) { fail(e); } }),
            u.admin ? null : ui.ibtn('trash', t('Konto löschen'), async () => { if (await ui.confirm(t('Konto löschen?'), t('Das Konto von %s und sein Abgleich auf dem Server werden gelöscht. Was auf den Geräten liegt, bleibt dort.', u.name), t('Löschen'), true)) try { draw((await api('user_del', { id: u.id })).users); } catch (e) { fail(e); } }))));
        const nn = h('input', { type: 'text', maxlength: 30, autocomplete: 'off', placeholder: t('Name') }), np = h('input', { type: 'text', maxlength: 200, autocomplete: 'off', placeholder: t('Passwort (mindestens 8 Zeichen)') });
        let ne = false;
        body.append(h('h3', { text: t('Konten') }), list, h('h3', { text: t('Konto hinzufügen') }), h('div', { class: 'inline' }, nn, np),
            ui.check(t('Darf die Inhalte des Hauses pflegen'), false, v => { ne = v; }),
            ui.btn('＋ ' + t('Konto anlegen'), async () => { err.hidden = true; try { draw((await api('user_add', { name: nn.value, pass: np.value, editor: ne })).users); nn.value = np.value = ''; SK.toast(t('Das Konto ist angelegt.')); } catch (e) { fail(e); } }, 'primary'),
            h('p', { class: 'hint', text: t('Wer kein Konto hat, nutzt die App wie gewohnt nur auf dem eigenen Gerät. Inhalte des Hauses entstehen überall dort, wo beim Speichern „Für alle im Haus bereitstellen“ angehakt ist.') }));
        try { draw((await api('users')).users); } catch (e) { fail(e); }
    };

    /* ---------- Update: nachsehen, einspielen, zurück (Administrator; solange es kein Konto gibt, auch ohne Anmeldung) ---------- */
    S.canUpdate = () => !SK.offline && (S.me ? !!S.me.admin : S.setup);
    /* Release-Hinweise von GitHub (Markdown) als schlichter Text */
    const plain = x => String(x || '').replace(/^\*\*Full Changelog\*\*.*$/gm, '').replace(/ by @[\w-]+ in https?:\/\/\S+/g, '').replace(/^#+\s*/gm, '')
        .replace(/^\s*[*-]\s+/gm, '• ').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
    S.updOpen = () => {
        const body = h('div', { class: 'form' }, h('p', { class: 'hint', text: t('Einen Moment …') }));
        const s = ui.sheet(t('Update'), body);
        let st = null, busy = false;
        const when = ts => new Date(ts * 1000).toLocaleString(SK.loc('_locale'), { dateStyle: 'short', timeStyle: 'short' });
        const load = async (what, data) => {
            if (busy) return;
            busy = true;
            try { st = await api(what || 'upd', data); } catch (e) { SK.toast(e.message); }
            busy = false;
            if (st) draw();
        };
        /* Nach Update oder Rückkehr neu laden, damit Seite und Dateien zusammenpassen (der Service Worker holt sich die neuen Dateien) */
        const reload = async msg => {
            SK.toast(msg, 6000);
            try {
                const sw = navigator.serviceWorker, r = sw && await sw.getRegistration();
                if (r) await Promise.race([new Promise(ok => sw.addEventListener('controllerchange', ok, { once: true })), r.update().then(() => new Promise(ok => setTimeout(ok, 8000)))]);
            } catch (e) {}
            location.reload();
        };
        const run = async (what, title, text, yes, done) => {
            if (!await ui.confirm(title, text, yes)) return;
            body.replaceChildren(h('p', { class: 'hint', text: t('Wird eingespielt, bitte warten …') }));
            try { const r = await api(what); s.close(); reload(done(r.v)); } catch (e) { SK.toast(e.message, 6000); load(); }
        };
        const install = () => run('upd_install', t('Auf Schatzkiste %s aktualisieren?', st.info.v),
            st.admin ? t('Die laufende Version wird vorher gesichert, zurück geht es jederzeit hier. Alle Inhalte und Einstellungen bleiben, wie sie sind.') : t('Alle Inhalte und Einstellungen bleiben, wie sie sind.'),
            t('Jetzt aktualisieren'), v => t('Schatzkiste %s ist installiert.', v));
        const rollback = () => run('upd_rollback', t('Zurück zu Schatzkiste %s?', st.prev), t('Die Programmdateien von vor dem letzten Update kommen zurück. Alle Inhalte und Einstellungen bleiben, wie sie sind.'),
            t('Zurück'), v => t('Schatzkiste %s ist wieder da.', v));
        const draw = () => {
            const notes = st.newer ? plain(st.info.notes) : '';
            body.replaceChildren(
                h('p', {}, h('b', { text: t('Installiert ist Schatzkiste %s.', st.have) })),
                st.error ? h('p', { class: 'error', text: st.error }) : null,
                st.newer ? h('p', { class: 'upnew', text: '✨ ' + t('Neu: Schatzkiste %s', st.info.v) }) : null,
                notes ? h('div', { class: 'notes', text: notes }) : null,
                st.newer && st.info.page ? h('p', { class: 'hint' }, h('a', { href: st.info.page, target: '_blank', rel: 'noopener', text: t('Alles dazu auf GitHub') })) : null,
                st.newer ? (st.locked ? h('p', { class: 'error', text: t('PHP darf die Datei %s nicht überschreiben. Bitte von Hand aktualisieren oder die Schreibrechte ändern.', st.locked) }) : ui.btn(t('Jetzt aktualisieren'), install, 'primary')) : null,
                !st.newer && st.at > 0 && !st.error && st.info ? h('p', { class: 'hint', text: t('Das ist die neueste Version (nachgesehen %s).', when(st.at)) }) : null,
                st.off ? null : ui.btn(t('Jetzt nach Updates suchen'), () => { body.prepend(h('p', { class: 'hint', text: t('Einen Moment …') })); load('upd_check'); }),
                st.off || !st.admin ? null : ui.check(t('Neue Versionen automatisch einspielen'), !!st.auto, v => load('upd_auto', { on: v })),
                h('p', { class: 'hint', text: st.off ? t('Updates sind auf diesem Server abgeschaltet (data/config.php).')
                    : t('Dafür fragt der Server bei GitHub nach, wo Schatzkiste veröffentlicht wird. Persönliches geht dabei nicht raus.') + (st.auto ? ' ' + t('Neue Versionen spielt er von selbst ein, höchstens alle 15 Minuten wird nachgesehen.') : '') }),
                st.prev ? ui.btn(t('Zurück zu Schatzkiste %s', st.prev), rollback) : null,
                !st.admin ? h('p', { class: 'hint', text: t('Zurückgehen und die Automatik umstellen kann der Administrator. Das erste Konto, das unter „Konto und Abgleich“ angelegt wird, ist Administrator.') }) : null);
        };
        load();
    };

    S.start = async () => {
        if (SK.offline) return;
        if (SK.ls.get('acct', false)) { await S.check(); S.run(); } else S.check();
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.me) S.soon(); });
        window.addEventListener('online', () => { if (S.me) S.soon(); });
        setInterval(() => { if (S.me && document.visibilityState === 'visible') S.run(); }, 5 * 60 * 1000);
    };
})();
