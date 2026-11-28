/* Schatzkiste – Speicher auf dem Gerät.
   SK.set   Einstellungen dieses Geräts (Aussehen, Zielgruppe, je Übung die Regler). localStorage, damit boot.js sie sofort hat.
   SK.db    alles Eigene als Schicht über den mitgelieferten Inhalten, in IndexedDB. Zwei Schichten:
            user  = meins (wird mit Konto zwischen den eigenen Geräten abgeglichen)
            house = Inhalte des Hauses (kommen vom Server, ändern darf sie nur, wer freigeschaltet ist)
   Jeder Eintrag hat einen Schlüssel mit Art davor und einen Zeitstempel t. Gelöschtes bleibt als { del: 1, t } stehen,
   damit der Abgleich weiß, dass es weg soll. Zusammenführen heißt: je Schlüssel gewinnt der neuere Stand.
     e:<id>  eigener Eintrag { c: Sammlung, x: Text, a: Lösung, n: Hinweis, g: [Schlagworte] }
     o:<id>  Änderung an einem mitgelieferten Eintrag { hide: 1 } oder { x, a, n }
     c:<id>  eigene Sammlung { name, icon, drawer }
     f:<id>  Favorit { on: 1 }
     p:<id>  Stundenplan { name, steps: [{ m, n }] }
     r:<id>  gespeicherte Gesprächsrunde { name, word, theme }
     n:<id>  Namensliste { name, names: [], off: [] } */
'use strict';
(() => {
    const SK = window.SK;
    const P = 'sk_';

    SK.ls = {
        get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(P + k)); return v == null ? d : v; } catch (e) { return d; } },
        set: (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
        del: k => { try { localStorage.removeItem(P + k); } catch (e) {} },
    };

    SK.set = SK.ls.get('set', {});
    SK.saveSet = () => SK.ls.set('set', SK.set);
    /** Für wen gerade gespielt wird: senioren, demenz, kinder oder alle */
    SK.aud = () => SK.set.aud || 'senioren';
    /** Regler einer Übung: SK.opt('rechnen', 'lvl', 2) liest, SK.opt('rechnen', 'lvl', undefined, 3) schreibt */
    SK.opt = (mod, k, def, val) => {
        const m = SK.set.mod = SK.set.mod || {};
        if (val !== undefined) { (m[mod] = m[mod] || {})[k] = val; SK.saveSet(); return val; }
        return m[mod] && m[mod][k] !== undefined ? m[mod][k] : def;
    };

    /* ---------- IndexedDB, mit localStorage als Notlösung (privater Modus, alte Browser) ---------- */
    let idb = null;
    const open = () => new Promise(res => {
        try {
            const r = indexedDB.open('schatzkiste', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('kv');
            r.onsuccess = () => res(r.result);
            r.onerror = () => res(null);
            r.onblocked = () => res(null);
        } catch (e) { res(null); }
    });
    const kvGet = k => new Promise(res => {
        if (!idb) return res(SK.ls.get('db_' + k, null));
        try { const r = idb.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result == null ? null : r.result); r.onerror = () => res(null); } catch (e) { res(null); }
    });
    const kvSet = (k, v) => new Promise(res => {
        if (!idb) return res(SK.ls.set('db_' + k, v));
        try { const tx = idb.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false); } catch (e) { res(false); }
    });

    const db = SK.db = { user: {}, house: {}, meta: { rev: 0, hrev: 0, dirty: false, hdirty: false }, listeners: [] };
    const dirtyKeys = new Set();
    const flush = SK.debounce(async () => {
        const keys = [...dirtyKeys]; dirtyKeys.clear();
        for (const k of keys) if (!await kvSet(k, db[k])) SK.toast(SK.t('Speichern ging nicht, der Speicher des Geräts ist voll.'));
    }, 250);
    db.save = (...keys) => { keys.forEach(k => dirtyKeys.add(k)); flush(); };
    db.changed = layer => { db.listeners.forEach(f => { try { f(layer); } catch (e) { console.error(e); } }); };

    db.load = async () => {
        idb = await open();
        for (const k of ['user', 'house', 'meta']) { const v = await kvGet(k); if (v && typeof v === 'object') db[k] = k === 'meta' ? Object.assign(db.meta, v) : v; }
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // bittet den Browser, die Daten nicht von sich aus zu löschen
    };

    const live = r => r && !r.del;
    /** Eintrag lesen. Ohne Angabe der Schicht: meins vor dem des Hauses. */
    db.get = (key, layer) => {
        if (layer) return live(db[layer][key]) ? db[layer][key] : null;
        return live(db.user[key]) ? db.user[key] : db.user[key] && db.user[key].del ? null : live(db.house[key]) ? db.house[key] : null;
    };
    /** Alle Einträge einer Art: [{ key, id, rec, layer }], Haus zuerst, Gelöschtes ausgelassen */
    db.all = (prefix, layer) => {
        const out = [];
        for (const l of layer ? [layer] : ['house', 'user']) {
            for (const key in db[l]) if (key.startsWith(prefix) && live(db[l][key])) out.push({ key, id: key.slice(prefix.length), rec: db[l][key], layer: l });
        }
        return out;
    };
    db.put = (key, rec, layer) => {
        layer = layer || 'user';
        db[layer][key] = Object.assign({}, rec, { t: Date.now() });
        delete db[layer][key].del;
        db.touch(layer);
        return db[layer][key];
    };
    db.del = (key, layer) => {
        layer = layer || 'user';
        if (!(key in db[layer])) return;
        db[layer][key] = { del: 1, t: Date.now() };
        db.touch(layer);
    };
    db.touch = layer => {
        db.meta[layer === 'house' ? 'hdirty' : 'dirty'] = true;
        db.save(layer, 'meta');
        db.changed(layer);
        if (SK.sync) SK.sync.soon();
    };
    /** Zwei Stände zusammenführen: je Schlüssel gewinnt der neuere. Liefert [Ergebnis, hat a etwas, das b fehlt?] */
    db.merge = (a, b) => {
        const out = Object.assign({}, b);
        let more = false;
        for (const k in a) {
            const x = a[k], y = b[k];
            if (!y || (x.t || 0) > (y.t || 0)) { out[k] = x; more = true; }
        }
        return [out, more];
    };
    /** Sehr alte Löschvermerke wegräumen (älter als ein Jahr), damit das Dokument nicht ewig wächst */
    db.prune = doc => { const old = Date.now() - 365 * 864e5; for (const k in doc) if (doc[k].del && (doc[k].t || 0) < old) delete doc[k]; return doc; };

    /* ---------- Sicherung als Datei ---------- */
    db.exportAll = () => ({ app: 'schatzkiste', format: 1, version: SK.v, date: new Date().toISOString(), user: db.user, settings: SK.set });
    /** Sicherung einspielen. mode 'merge' führt zusammen, 'replace' ersetzt alles Eigene. Liefert die Zahl der Einträge oder -1. */
    db.importAll = (data, mode) => {
        if (!data || data.app !== 'schatzkiste' || typeof data.user !== 'object' || !data.user) return -1;
        const clean = {};
        for (const k in data.user) {
            const r = data.user[k];
            if (/^[a-z]:[\w:.\-]{1,80}$/.test(k) && r && typeof r === 'object' && !Array.isArray(r)) clean[k] = Object.assign({}, r, { t: mode === 'replace' ? Date.now() : (+r.t || Date.now()) });
        }
        if (mode === 'replace') {
            const now = Date.now();
            for (const k in db.user) if (!(k in clean)) clean[k] = { del: 1, t: now };
            db.user = clean;
        } else {
            db.user = db.merge(clean, db.user)[0];
        }
        if (data.settings && typeof data.settings === 'object' && mode === 'replace') { SK.set = data.settings; SK.saveSet(); }
        db.touch('user');
        return Object.keys(data.user).length;
    };

    /* ---------- Zuletzt benutzt, Favoriten ---------- */
    SK.recent = {
        list: () => SK.ls.get('recent', []),
        add: id => { const l = SK.recent.list().filter(x => x !== id); l.unshift(id); SK.ls.set('recent', l.slice(0, 8)); },
    };
    SK.fav = {
        has: id => !!db.get('f:' + id),
        toggle: id => { if (SK.fav.has(id)) db.del('f:' + id); else db.put('f:' + id, { on: 1 }); return SK.fav.has(id); },
        list: () => db.all('f:', 'user').map(x => x.id),
    };
})();
