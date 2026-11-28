#!/usr/bin/env node
/* Schatzkiste – prüft Konten und Abgleich gegen einen echten PHP-Server (php -S) in einem Wegwerf-Ordner:
   einrichten, anmelden, Rechte, Abgleich mit Konflikt, Inhalte des Hauses, Konten verwalten, abmelden.
   Aufruf: node tools/test-api.js   (braucht php mit pdo_sqlite) */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sk-api-'));
fs.cpSync(path.join(root, 'app'), path.join(tmp, 'app'), { recursive: true });
fs.copyFileSync(path.join(root, 'index.php'), path.join(tmp, 'index.php'));
fs.mkdirSync(path.join(tmp, 'data'));
fs.writeFileSync(path.join(tmp, 'data', 'config.php'), "<?php\nreturn array('auto_update' => false);\n");
const port = 8700 + Math.floor(Math.random() * 200), base = `http://127.0.0.1:${port}/`;
const php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', tmp], { stdio: 'ignore' });
let fails = 0, n = 0;
const ok = (cond, what) => { n++; if (!cond) { fails++; console.log('FEHLER  ' + what); } };

/** Ein „Gerät“: merkt sich Cookie und Kennzeichen */
const device = () => {
    const d = { cookie: '', csrf: '' };
    d.call = async (what, data, headers) => {
        const r = await fetch(base + '?action=api', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', 'X-SK': '1', 'X-SK-CSRF': d.csrf, Cookie: d.cookie }, headers || {}), body: JSON.stringify(Object.assign({ do: what }, data || {})) });
        const set = r.headers.get('set-cookie');
        if (set) d.cookie = set.split(';')[0];
        let j = null; try { j = await r.json(); } catch (e) {}
        return { status: r.status, j: j || {} };
    };
    d.login = async (name, pass) => { const r = await d.call('login', { name, pass }); const s = await d.call('state'); d.csrf = s.j.me ? s.j.me.csrf : ''; return r; };
    return d;
};

(async () => {
    for (let i = 0; i < 50; i++) { try { await fetch(base + '?action=manifest'); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); } }
    const page = await fetch(base);
    ok(page.status === 200 && (await page.text()).includes('id="app"'), 'Seite wird ausgeliefert');
    ok((await fetch(base + '?action=content&l=de')).status === 200, 'Inhalte werden ausgeliefert');
    ok((await fetch(base + '?action=asset&f=../index.php')).status === 404, 'kein Ausbruch aus assets/');

    const a = device();
    let r = await a.call('state');
    ok(r.j.setup === true && r.j.me === null, 'am Anfang: einrichten nötig, niemand angemeldet');
    r = await a.call('upd');
    ok(r.status === 200 && r.j.have && r.j.admin === false, 'Update: ohne Konten darf jeder den Stand sehen');
    ok((await a.call('upd_rollback')).status === 403 && (await a.call('upd_auto', { on: false })).status === 403, 'Update: ohne Konto kein Zurück und keine Automatik');
    ok(!fs.readdirSync(path.join(tmp, 'data')).some(f => f.endsWith('.sqlite')), 'ohne Konto entsteht keine Datenbank');
    r = await a.call('state', {}, { 'X-SK': undefined });
    r = await fetch(base + '?action=api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"do":"state"}' });
    ok(r.status === 400, 'ohne die Kopfzeile X-SK wird abgelehnt');
    r = await a.call('sync', { rev: 0 });
    ok(r.status === 401, 'Abgleich ohne Anmeldung wird abgelehnt');
    r = await a.call('setup', { name: 'Leitung', pass: 'kurz', pass2: 'kurz' });
    ok(r.status === 400, 'zu kurzes Passwort wird abgelehnt');
    r = await a.call('setup', { name: 'Leitung', pass: 'ganz-geheim-1', pass2: 'ganz-geheim-1' });
    ok(r.status === 200, 'erstes Konto wird angelegt');
    r = await a.call('state'); a.csrf = r.j.me && r.j.me.csrf;
    ok(r.j.me && r.j.me.admin && r.j.me.editor && r.j.setup === false, 'erstes Konto ist Administrator');
    ok((await device().call('upd')).status === 403, 'Update: mit Konten nicht mehr ohne Anmeldung');
    r = await a.call('upd_auto', { on: true });
    ok(r.status === 200 && r.j.admin === true && r.j.auto === true, 'Update: Administrator schaltet die Automatik ein');
    r = await a.call('upd_auto', { on: false });
    ok(r.status === 200 && r.j.auto === false && /'auto_update' => false/.test(fs.readFileSync(path.join(tmp, 'data', 'config.php'), 'utf8')), 'Update: und wieder aus, steht in data/config.php');
    r = await device().call('setup', { name: 'Zweiter', pass: 'ganz-geheim-2', pass2: 'ganz-geheim-2' });
    ok(r.status === 403, 'ein zweites Einrichten ist nicht möglich');

    r = await a.call('user_add', { name: 'Anna', pass: 'annas-passwort', editor: false });
    ok(r.status === 200 && r.j.users.length === 2, 'Administrator legt ein Konto an');
    r = await a.call('user_add', { name: 'anna', pass: 'annas-passwort' });
    ok(r.status === 400, 'derselbe Name geht nicht zweimal');
    const saved = a.csrf; a.csrf = 'falsch';
    r = await a.call('users'); ok(r.status === 403, 'falsches Kennzeichen wird abgelehnt'); a.csrf = saved;

    const b = device();
    r = await b.login('Anna', 'falsch'); ok(r.status === 401, 'falsches Passwort wird abgelehnt');
    r = await b.login('Anna', 'annas-passwort'); ok(r.status === 200 && b.csrf, 'Anna meldet sich an');
    r = await b.call('users'); ok(r.status === 403, 'Anna darf keine Konten sehen');
    r = await b.call('sync', { rev: 0, hrev: 0, hdoc: { 'e:x': { c: 'quiz', x: 'Frage', t: 1 } } });
    ok(r.status === 403, 'Anna darf die Inhalte des Hauses nicht ändern');

    /* Abgleich: zwei Geräte von Anna */
    const b2 = device(); await b2.login('Anna', 'annas-passwort');
    r = await b.call('sync', { rev: 0, hrev: 0, doc: { 'e:1': { c: 'quiz', x: 'Eins', t: 10 } } });
    ok(r.j.rev === 1 && !r.j.doc, 'Gerät 1 schickt seinen Stand');
    r = await b2.call('sync', { rev: 0, hrev: 0, doc: { 'e:2': { c: 'quiz', x: 'Zwei', t: 20 } } });
    ok(r.j.rev === 1 && r.j.doc && r.j.doc['e:1'] && !r.j.doc['e:2'], 'Gerät 2 hat einen alten Stand und bekommt den des Servers zurück');
    r = await b2.call('sync', { rev: 1, hrev: 0, doc: Object.assign({}, r.j.doc, { 'e:2': { c: 'quiz', x: 'Zwei', t: 20 } }) });
    ok(r.j.rev === 2 && !r.j.doc, 'Gerät 2 führt zusammen und schickt noch einmal');
    r = await b.call('sync', { rev: 1, hrev: 0 });
    ok(r.j.rev === 2 && r.j.doc['e:1'] && r.j.doc['e:2'], 'Gerät 1 bekommt beide Einträge');
    r = await a.call('sync', { rev: 0, hrev: 0 });
    ok(r.j.rev === undefined || !r.j.doc || !r.j.doc['e:1'], 'die Leitung sieht Annas Einträge nicht');

    /* Haus */
    r = await a.call('sync', { rev: 0, hrev: 0, hdoc: { 'e:h': { c: 'quiz', x: 'Hausfrage', t: 5 } } });
    ok(r.j.hrev === 1, 'die Leitung legt Inhalte des Hauses an');
    r = await b.call('sync', { rev: 2, hrev: 0 });
    ok(r.j.hrev === 1 && r.j.hdoc['e:h'] && r.j.editor === false, 'Anna bekommt die Inhalte des Hauses');
    r = await a.call('user_set', { id: r.j && 2, editor: true });
    r = await b.call('sync', { rev: 2, hrev: 1, hdoc: { 'e:h': { c: 'quiz', x: 'Hausfrage', t: 5 }, 'e:h2': { c: 'quiz', x: 'Von Anna', t: 6 } } });
    ok(r.j.hrev === 2 && r.j.editor === true, 'mit Freigabe darf Anna die Inhalte des Hauses pflegen');
    r = await b.call('sync', { rev: 2, hrev: 2, doc: 'kein Objekt' });
    ok(r.status === 400, 'Unsinn als Dokument wird abgelehnt');

    /* Passwort, Löschen, Abmelden */
    r = await b.call('me_pass', { old: 'falsch', pass: 'neues-passwort-1' }); ok(r.status === 400, 'Passwort ändern nur mit dem alten');
    r = await b.call('me_pass', { old: 'annas-passwort', pass: 'neues-passwort-1' }); ok(r.status === 200, 'Anna ändert ihr Passwort');
    r = await b2.call('sync', { rev: 2, hrev: 2 }); ok(r.status === 401, 'Annas anderes Gerät ist danach abgemeldet');
    r = await a.call('user_del', { id: 1 }); ok(r.status === 400, 'das Konto des Administrators lässt sich nicht löschen');
    r = await a.call('user_del', { id: 2 }); ok(r.status === 200 && r.j.users.length === 1, 'die Leitung löscht Annas Konto');
    r = await b.call('sync', { rev: 2, hrev: 2 }); ok(r.status === 401, 'Anna ist danach abgemeldet');
    r = await a.call('logout'); ok(r.status === 200, 'abmelden');
    r = await a.call('state'); ok(r.j.me === null, 'nach dem Abmelden ist niemand angemeldet');
    for (let i = 0; i < 6; i++) r = await device().call('login', { name: 'Leitung', pass: 'falsch' + i });
    r = await device().call('login', { name: 'Leitung', pass: 'ganz-geheim-1' });
    ok(r.status === 401 && /Fehlversuche/.test(r.j.error || ''), 'nach vielen Fehlversuchen greift die Bremse');

    php.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`${n} Prüfungen, ${fails} Fehler`);
    process.exit(fails ? 1 : 0);
})().catch(e => { php.kill(); console.error(e); process.exit(1); });
