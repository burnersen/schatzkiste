/* Schatzkiste – alle Übungen und Werkzeuge. Eine Zeile pro Übung:
     M(Kennung, Schublade, Symbol, Name, Beschreibung, { … })
   Ohne weitere Angabe ist es eine Kartenübung über die Sammlung mit derselben Kennung (app/content/). Angaben:
     src / srcK   Sammlung(en), srcK für Kinder          aud    für wen: s Senioren, d mit Demenz, k Kinder (ohne Angabe alle)
     make         erzeugt die Karte (gen.js)             render eigene Bedienung (tools.js, runde.js)
     opts         eigene Regler                          lvl: false keine Stufen
     hidden       Begriff erst beim Antippen zeigen      g      Zwischenüberschrift in der Schublade
     ask          was zu tun ist, steht groß über der Karte
     how          kurze Anleitung                        goals  was die Übung trainiert
   Eine neue Kartenübung braucht nur eine Sammlung in einer Textdatei und eine Zeile hier. */
'use strict';
(() => {
    const SK = window.SK, G = SK.gen, T = SK.tools;
    SK.DRAWERS = {
        wort: { e: '🔤', name: 'Wörter und Sprache', hue: 205 },
        zahl: { e: '🔢', name: 'Rechnen und Knobeln', hue: 265 },
        merk: { e: '🧠', name: 'Merken und Konzentrieren', hue: 325 },
        wissen: { e: '💡', name: 'Wissen und Raten', hue: 42 },
        erz: { e: '📖', name: 'Erzählen und Fantasie', hue: 18 },
        runde: { e: '💬', name: 'Gesprächsrunde und Biografie', hue: 165, intro: 'Offene Fragen ohne Richtig und Falsch. Jede und jeder erzählt, so viel sie oder er mag.' },
        musik: { e: '🎵', name: 'Musik und Bewegung', hue: 125 },
        werk: { e: '🧰', name: 'Werkzeuge', hue: 230 },
    };
    const list = [];
    const M = (id, d, e, name, desc, x) => list.push(Object.assign({ id, d, e, name, desc, src: x && (x.make || x.render) ? undefined : id }, x || {}));
    const seg = (k, label, choices, def) => ({ k, label, choices, def });
    const W = 'Wortfindung', K = 'Konzentration', MF = 'Merkfähigkeit', L = 'logisches Denken', A = 'assoziatives Denken', F = 'Fantasie und Kreativität', LZ = 'Langzeitgedächtnis', WA = 'Wahrnehmung', U = 'Urteilsfähigkeit', S = 'Strukturieren', FO = 'Formulieren', DF = 'Denkflexibilität';

    /* ---------- Wörter und Sprache ---------- */
    let g = 'Vertrautes ergänzen';
    M('sprichwoerter', 'wort', '📜', 'Sprichwörter ergänzen', 'Der Anfang steht da, die Runde ergänzt.', { ask: 'Wie geht es weiter?', g, aud: 'sd', goals: [LZ, W], how: 'Den Anfang vorlesen und der Runde Zeit lassen. Antippen zeigt das Ende. Danach gern fragen: Was bedeutet das? Wer hat das früher gesagt?' });
    M('redewendungen', 'wort', '🗣️', 'Redewendungen erklären', 'Was bedeutet das eigentlich?', { ask: 'Was bedeutet das?', g, aud: 's', goals: [LZ, FO], how: 'Die Redewendung vorlesen und die Runde erklären lassen. Die Auflösung nennt Bedeutung und oft auch die Herkunft.' });
    M('verdreht', 'wort', '🔀', 'Verdrehte Sprichwörter', 'Zwei Sprichwörter sind vermischt. Welche?', { ask: 'Welche zwei Sprichwörter stecken darin?', g, aud: 's', goals: [LZ, DF] });
    M('zwillinge', 'wort', '👫', 'Zwillingswörter', 'Salz und …? Was gehört zusammen?', { ask: 'Was gehört dazu?', g, goals: [LZ, A] });
    M('vergleiche', 'wort', '🐻', 'Vergleiche ergänzen', 'Stark wie …, schlau wie …', { ask: 'Wie geht es weiter?', g, goals: [LZ, A] });
    M('bauernregeln', 'wort', '🌦️', 'Bauernregeln', 'Wetterregeln ergänzen.', { ask: 'Wie geht es weiter?', g, aud: 'sd', goals: [LZ] });
    M('gedichte', 'wort', '🪶', 'Gedichte ergänzen', 'Bekannte Verse: Wie geht es weiter?', { ask: 'Wie geht es weiter?', g, aud: 'sd', goals: [LZ], how: 'Die Zeile vorlesen, die Runde spricht weiter. Die Auflösung nennt auch, von wem das Gedicht ist.' });
    g = 'Wortschatz';
    M('reime', 'wort', '🎶', 'Reimfamilien', 'Was reimt sich auf …?', { ask: 'Was reimt sich darauf?', g, goals: [W, A], how: 'Das Wort nennen und gemeinsam Reimwörter sammeln. Die Auflösung zeigt eine Auswahl.' });
    M('gegensaetze', 'wort', '↔️', 'Gegensätze', 'Das Gegenteil von …', { ask: 'Was ist das Gegenteil?', g, goals: [W, DF] });
    M('oberbegriffe', 'wort', '🗂️', 'Oberbegriffe', 'Apfel, Birne, Pflaume sind …', { ask: 'Was ist der Oberbegriff?', g, goals: [S, W] });
    M('nennt5', 'wort', '🖐️', 'Nennt fünf …', 'Fünf Dinge zu einem Stichwort.', { g, srcK: 'nennt5-kinder', lvl: false, goals: [W, A] });
    M('bruecken', 'wort', '🌉', 'Brückenwörter', 'Welches Wort passt hinter das erste und vor das zweite?', { ask: 'Welches Wort passt dazwischen?', g, aud: 's', goals: [W, DF], how: 'Gesucht ist ein Wort, das mit beiden ein neues Wort bildet. Beispiel: Haus … Schloss, gesucht ist Tür: Haustür und Türschloss.' });
    M('wortanfang', 'wort', '🧩', 'Wortanfänge und Wortenden', 'Wörter, die mit Sonnen… beginnen.', { g, aud: 's', lvl: false, goals: [W] });
    M('silben', 'wort', '✂️', 'Silbenrätsel', 'Durcheinander geratene Silben ordnen.', { ask: 'Welches Wort ergeben die Silben?', g, aud: 'sk', goals: [K, W] });
    M('teekessel', 'wort', '🫖', 'Teekesselchen', 'Ein Wort, zwei Bedeutungen.', { ask: 'Ein Wort, zwei Bedeutungen: Welches?', g, aud: 'sk', goals: [A, DF] });
    M('zungenbrecher', 'wort', '👅', 'Zungenbrecher', 'Langsam beginnen, dann schneller.', { ask: 'Erst langsam, dann schneller', g, lvl: false, goals: [K, FO] });
    g = 'Wortspiele';
    const QXY = { k: 'qxy', label: 'Schwierige Buchstaben', type: 'check', text: 'Auch Q, X und Y' };
    M('slf', 'wort', '🏙️', 'Stadt, Land, Fluss', 'Ein Buchstabe und Kategorien wie Beruf, Blume, Gericht.', { g, render: T.slf, opts: [seg('n', 'Kategorien auf einmal', [[1, '1'], [2, '2'], [3, '3'], [5, '5']], 1), seg('set', 'Kategorien', [['gross', 'viele verschiedene'], ['klassisch', 'klassisch']], 'gross'), QXY], goals: [W, DF], how: 'Buchstabe und Kategorie stehen nebeneinander. Wer zuerst etwas Passendes sagt, bekommt den Punkt. „Beides neu“ zieht Buchstabe und Kategorie, die beiden anderen Knöpfe tauschen nur eines von beiden. In der Leiste unten sieht man, welche Buchstaben schon dran waren, Antippen wählt einen aus.' });
    M('abc', 'wort', '🔡', 'ABC-Runde', 'Ein Thema, dann reihum von A bis Z.', { g, src: 'abc-themen', render: T.abc, opts: [seg('order', 'Reihenfolge der Buchstaben', [['abc', 'von A bis Z'], ['zufall', 'zufällig']], 'abc'), QXY], goals: [W, S], how: 'Das Thema bleibt oben stehen, darunter erscheint der Buchstabe. Reihum nennt jede und jeder ein Wort zum Thema mit diesem Buchstaben, „Weiter“ geht zum nächsten. In der Leiste unten sieht man, welche Buchstaben schon dran waren, Antippen springt zu einem Buchstaben. „Neues Thema“ zieht ein anderes Thema und beginnt wieder vorn. Unter „Anpassen“ gibt es die zufällige Reihenfolge und Q, X und Y.' });
    M('wortkette', 'wort', '⛓️', 'Wortkette', 'Das nächste Wort beginnt mit dem letzten Buchstaben.', { g, lvl: false, make: () => { const w = SK.draw('wortkette', SK.items(['woerter-dinge', 'woerter-natur'])); return w ? { q: w.x, label: 'Startwort. Reihum: Das nächste Wort beginnt mit dem letzten Buchstaben', n: '' } : null; }, goals: [W, K] });
    M('salat', 'wort', '🥗', 'Buchstabensalat', 'Welches Wort steckt in den Buchstaben?', { g, aud: 'sk', make: G.salat, goals: [K, DF] });
    M('wortfinden', 'wort', '🔎', 'Wörter im Wort', 'Aus einem langen Wort viele kleine bilden.', { ask: 'Welche Wörter stecken darin?', g, aud: 's', src: 'langwoerter', lvl: false, solveLabel: 'Beispiele zeigen', goals: [K, W] });
    M('saetze', 'wort', '✍️', 'Sätze aus Buchstaben', 'Aus Anfangsbuchstaben einen Satz bilden.', { g, aud: 'sk', make: G.saetze, goals: [F, FO] });
    M('rueckwaerts', 'wort', '🔙', 'Wörter rückwärts', 'Rückwärts lesen oder buchstabieren.', { g, aud: 's', make: G.rueckwaerts, opts: [seg('dir', 'Aufgabe', [['lesen', 'rückwärts Geschriebenes erkennen'], ['sagen', 'selbst rückwärts buchstabieren']], 'lesen')], goals: [K] });
    M('bilderraetsel', 'wort', '🖼️', 'Bilderrätsel', 'Zwei Bilder ergeben ein Wort.', { ask: 'Welches Wort ergeben die Bilder?', g, goals: [A, W] });

    /* ---------- Rechnen und Knobeln ---------- */
    g = 'Rechnen';
    M('rechnen', 'zahl', '➕', 'Kopfrechnen', 'Plus, Minus, Mal und Geteilt, immer neu.', { g, make: G.rechnen, opts: [seg('ops', 'Rechenart', [['mix', 'gemischt'], ['pm', 'Plus und Minus'], ['md', 'Mal und Geteilt'], ['+', 'Plus'], ['-', 'Minus'], ['×', 'Mal'], [':', 'Geteilt']], 'mix')], goals: [K, L] });
    M('reihe', 'zahl', '🔢', 'Zahlenreihen', 'Wie geht die Reihe weiter?', { g, aud: 'sk', make: G.reihe, goals: [L] });
    M('kette', 'zahl', '🧮', 'Rechenkette', 'Schritt für Schritt im Kopf mitrechnen.', { g, aud: 'sk', make: G.kette, goals: [K, MF] });
    M('einkauf', 'zahl', '🛒', 'Einkaufen', 'Preise zusammenzählen, Wechselgeld ausrechnen.', { g, aud: 's', make: G.einkauf, goals: [K, L] });
    M('geld', 'zahl', '🪙', 'Geld zählen', 'Münzen und Scheine zusammenzählen.', { g, make: G.geld, goals: [K] });
    M('uhr', 'zahl', '🕓', 'Uhr lesen', 'Wie spät ist es?', { g, make: G.uhr, goals: [WA] });
    g = 'Knobeln';
    M('raetsel', 'zahl', '❓', 'Rätsel', 'Was ist das? Klassische Rätsel.', { g, srcK: 'raetsel-kinder', goals: [A, L] });
    M('scherzfragen', 'zahl', '😄', 'Scherzfragen', 'Zum Schmunzeln und um die Ecke denken.', { g, aud: 'sk', goals: [DF] });
    M('logik', 'zahl', '🧠', 'Denksport', 'Kleine Logikrätsel.', { g, aud: 's', goals: [L] });
    M('passtnicht', 'zahl', '🚫', 'Was passt nicht?', 'Vier Begriffe, einer tanzt aus der Reihe.', { ask: 'Was passt nicht dazu?', g, goals: [S, U] });
    M('reihenfolgen', 'zahl', '🪜', 'Reihenfolgen ordnen', 'Was kommt zuerst, was danach?', { g, lvl: false, solveLabel: 'Richtige Reihenfolge', make: () => { const d = SK.draw('reihenfolgen', SK.items('reihenfolgen')); if (!d) return null; const steps = d.a.split(/\s*;\s*/); return { head: d.x, q: SK.shuffle(steps), a: steps.map((s, i) => (i + 1) + '. ' + s), label: 'Bringt die Schritte in die richtige Reihenfolge' }; }, goals: [S, L] });
    M('vergleichsfragen', 'zahl', '⚖️', 'Was ist mehr?', 'Größer, schwerer, älter, schneller?', { g, aud: 'sk', goals: [U] });
    M('muster', 'zahl', '🔵', 'Muster fortsetzen', 'Welches Zeichen kommt als nächstes?', { g, make: G.muster, goals: [L, WA] });

    /* ---------- Merken und Konzentrieren ---------- */
    g = 'Merken';
    M('merkliste', 'merk', '📝', 'Merkliste', 'Wörter einprägen, verdecken, aufzählen.', { g, make: G.merkliste, opts: [seg('n', 'Wie viele Wörter?', [[3, '3'], [5, '5'], [7, '7'], [10, '10'], [12, '12']], 5)], goals: [MF], how: 'Die Wörter gemeinsam lesen und einprägen, gern mit einer kleinen Geschichte dazu. Dann verdecken und zusammen aufzählen.' });
    M('kim', 'merk', '🫥', 'Was fehlt?', 'Dinge ansehen, eins verschwindet.', { g, make: G.kim, opts: [seg('n', 'Wie viele Dinge?', [[4, '4'], [6, '6'], [8, '8'], [12, '12']], 6)], goals: [MF, WA] });
    M('paare', 'merk', '🃏', 'Paare finden', 'Karten aufdecken und Paare suchen.', { g, render: T.paare, opts: [seg('n', 'Wie viele Paare?', [[4, '4'], [6, '6'], [8, '8'], [10, '10'], [12, '12']], 6), seg('kind', 'Karten', [['bild', 'Bild und Bild'], ['bildwort', 'Bild und Wort'], ['wort', 'Wortpaare (Salz und Pfeffer)']], 'bild')], goals: [MF, K] });
    M('zahlenmerken', 'merk', '🔟', 'Zahlen merken', 'Die Ziffernfolge wächst von Runde zu Runde.', { g, aud: 'sk', make: G.zahlenmerken, goals: [MF] });
    M('koffer', 'merk', '🧳', 'Koffer packen', 'Ich packe meinen Koffer, die App merkt sich die Reihe.', { g, lvl: false, make: G.koffer, goals: [MF] });
    M('merkgeschichten', 'merk', '📚', 'Merkgeschichte', 'Eine kurze Geschichte, danach Fragen dazu.', { g, aud: 'sk', lvl: false, solveLabel: 'Antworten zeigen', make: () => { const d = SK.draw('merkgeschichten', SK.items('merkgeschichten')); if (!d) return null; const qa = d.a.split(/\s*;\s*/).map(p => p.split(/\s*=\s*/)); return { q: d.x, coverQ: qa.map(p => p[0]), a: qa.map(p => p[0] + ' ' + (p[1] || '')), hideQ: true, aOnly: true, label: 'Vorlesen, dann verdecken und die Fragen beantworten' }; }, goals: [MF, K] });
    M('rueckwaerts-aufgaben', 'merk', '⏪', 'Rückwärts aufsagen', 'Wochentage, Monate, Zahlen rückwärts.', { g, aud: 'sk', goals: [K, DF] });
    g = 'Genau hinsehen';
    M('suche', 'merk', '🔍', 'Symbole zählen', 'Wie oft ist das Symbol im Feld?', { g, make: G.suche, goals: [WA, K] });
    M('unterschied', 'merk', '👀', 'Finde den Unterschied', 'Zwei Felder, ein Symbol ist anders.', { g, make: G.unterschied, goals: [WA, K] });
    M('stroop', 'merk', '🎨', 'Farbe oder Wort', 'Sagt die Farbe, nicht das Wort.', { g, aud: 'sk', make: G.stroop, goals: [K, DF] });
    M('zaehlen', 'merk', '🔠', 'Buchstaben zählen', 'Wie oft kommt der Buchstabe im Satz vor?', { g, aud: 'sk', make: G.zaehlen, goals: [K] });
    M('fehlergeschichten', 'merk', '🕵️', 'Fehlergeschichte', 'In der Geschichte stimmt etwas nicht. Wer merkt es?', { ask: 'Was stimmt hier nicht?', g, aud: 'sk', lvl: false, solveLabel: 'Fehler zeigen', goals: [K, U] });

    /* ---------- Wissen und Raten ---------- */
    g = 'Quiz';
    M('quiz', 'wissen', '🎓', 'Quiz', 'Allgemeinwissen aus vielen Gebieten.', { g, srcK: 'quiz-kinder', goals: [LZ] });
    M('wahrfalsch', 'wissen', '✅', 'Wahr oder falsch?', 'Stimmt das?', { ask: 'Stimmt das?', g, goals: [U] });
    M('schaetzen', 'wissen', '📏', 'Schätzfragen', 'Wie hoch, wie weit, wie viele?', { g, aud: 'sk', goals: [U], how: 'Jede und jeder schätzt, die Runde einigt sich oder der Mittelwert zählt. Wer am nächsten liegt, gewinnt.' });
    M('hauptstaedte', 'wissen', '🌍', 'Hauptstädte', 'Wie heißt die Hauptstadt von …?', { ask: 'Wie heißt die Hauptstadt?', g, aud: 'sk', goals: [LZ] });
    M('kennzeichen', 'wissen', '🚗', 'Autokennzeichen', 'Woher kommt das Auto?', { ask: 'Woher kommt das Auto?', g, aud: 's', goals: [LZ] });
    M('tierkinder', 'wissen', '🐣', 'Tiere', 'Tierkinder, Tierlaute, Tierfamilien.', { g, goals: [LZ, W] });
    g = 'Raten';
    M('maerchen', 'wissen', '🏰', 'Märchen raten', 'Drei Hinweise, welches Märchen ist es?', { ask: 'Welches Märchen ist das?', g, goals: [LZ, A] });
    M('berufe', 'wissen', '👷', 'Berufe raten', 'Wer arbeitet mit diesen Dingen?', { ask: 'Welcher Beruf ist das?', g, goals: [A, LZ] });
    M('kochen', 'wissen', '🍲', 'Was wird gekocht?', 'Die Zutaten stehen da, welches Gericht wird es?', { ask: 'Was wird daraus gekocht?', g, aud: 'sd', goals: [A, LZ] });
    g = 'Von früher';
    M('frueher-dinge', 'wissen', '🕰️', 'Dinge von früher', 'Wozu brauchte man das?', { g, aud: 'sd', goals: [LZ, FO] });
    M('alte-woerter', 'wissen', '📻', 'Alte Wörter', 'Was ist ein Trottoir, was ein Backfisch?', { g, aud: 'sd', goals: [LZ, W] });
    M('masse', 'wissen', '⚖️', 'Alte Maße und Geld', 'Dutzend, Pfund, Groschen und Mark.', { g, aud: 's', goals: [LZ] });

    /* ---------- Erzählen und Fantasie ---------- */
    M('woerter3', 'erz', '3️⃣', '3 Wörter Geschichte', 'Drei Wörter, daraus erfindet die Runde eine Geschichte.', { render: T.woerter3, opts: [seg('n', 'Wie viele Wörter?', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], 3)], goals: [F, FO], how: 'Drei Wörter erscheinen groß. Reihum sagt jede und jeder einen Satz, bis alle Wörter in der Geschichte vorkamen. Antippen zieht ein einzelnes Wort neu, über „Eigene Wörter“ lassen sich Wörter eintippen.' });
    M('geschichtenanfaenge', 'erz', '🌅', 'Geschichtenanfänge', 'Der erste Satz steht da. Wie geht es weiter?', { ask: 'Wie geht die Geschichte weiter?', lvl: false, goals: [F, FO] });
    M('satzanfaenge', 'erz', '💭', 'Satzanfänge', 'Am schönsten war es, als …', { ask: 'Wer führt den Satz zu Ende?', lvl: false, goals: [FO, LZ] });
    M('waswaerewenn', 'erz', '🤔', 'Was wäre, wenn …?', 'Fragen zum Fantasieren.', { srcK: 'waswaerewenn-kinder', lvl: false, goals: [F] });
    M('entwederoder', 'erz', '🔀', 'Entweder oder', 'Berge oder Meer? Und warum?', { ask: 'Was ist schöner? Und warum?', lvl: false, goals: [U, FO] });
    M('alltag', 'erz', '🏠', 'Was tun, wenn …?', 'Alltagsfragen mit vielen richtigen Antworten.', { aud: 'sk', lvl: false, solveLabel: 'Ideen zeigen', goals: [U, L] });

    /* ---------- Gesprächsrunde und Biografie ---------- */
    M('runde', 'runde', '🗣️', 'Themenwelten und eigenes Thema', 'Eine ganze Gesprächsrunde zu jedem Thema.', { render: SK.rundeRender, how: 'Ein Thema wählen oder ein beliebiges Wort eintippen. Die App stellt eine Runde zusammen: Einstieg, Erzählfragen, Fragen zum eigenen Leben, Aktivierung, Sinnesimpuls und Abschluss.' });
    M('lebensbuch', 'runde', '📔', 'Lebensbuch', 'Biografische Fragen entlang der Lebensphasen.', { aud: 'sd', render: SK.lebenRender, noplan: false });
    M('gespraechskarten', 'runde', '💬', 'Gesprächskarten', 'Bunt gemischte Fragen für den Austausch.', { lvl: false, aud: 'sd', goals: [FO] });
    M('erinnerung', 'runde', '🎞️', 'Erinnerungskarten', 'Weißt du noch? Dinge und Gewohnheiten von früher.', { lvl: false, aud: 'sd', goals: [LZ, FO] });
    M('erzaehlkreis-kinder', 'runde', '🧒', 'Erzählkreis', 'Fragen für den Morgenkreis.', { lvl: false, aud: 'k' });
    M('sinne', 'runde', '👃', 'Sinneskarten', 'Riechen, schmecken, fühlen, hören, sehen.', { lvl: false, goals: [WA, LZ], solveLabel: 'Tipp: Das kann man mitbringen' });
    M('kalender', 'runde', '📅', 'Kalenderblatt', 'Was ist heute? Wochentag, Datum, Jahreszeit.', { render: T.kalender });
    M('begruessung', 'runde', '👋', 'Begrüßungsrunde', 'Rituale und Fragen zum Ankommen.', { lvl: false });
    M('dankbar', 'runde', '💐', 'Dankbarkeit und Komplimente', 'Wofür bin ich dankbar? Was schätze ich an anderen?', { lvl: false, aud: 'sd' });
    M('abschluss', 'runde', '🌙', 'Abschluss und gute Wünsche', 'Ein schöner Schluss für jede Runde.', { lvl: false });

    /* ---------- Musik und Bewegung ---------- */
    g = 'Musik';
    M('lieder', 'musik', '🎼', 'Lieder ergänzen', 'Eine Zeile steht da. Wie geht es weiter?', { ask: 'Wie geht das Lied weiter?', g, aud: 'sd', goals: [LZ], how: 'Die Zeile vorlesen oder ansingen, die Runde singt weiter. Alle Lieder sind alte Volkslieder.' });
    M('liedtitel', 'musik', '🎤', 'Lied ansingen', 'Ein Lied wird gezogen und gemeinsam gesungen.', { ask: 'Dieses Lied singen wir zusammen', g, srcK: 'kinderlieder', lvl: false, goals: [LZ] });
    M('rhythmen', 'musik', '👏', 'Klatschen und Rhythmus', 'Rhythmen zum Nachmachen.', { g, goals: [K, MF] });
    g = 'Bewegung';
    M('sitzgymnastik', 'musik', '🪑', 'Sitzgymnastik', 'Übungen im Sitzen.', { g, aud: 'sd', lvl: false, goals: ['Beweglichkeit'], how: 'Jede Übung langsam vormachen, alle machen mit, so gut es geht. Nichts darf wehtun. Mit der Sanduhr unter „Anpassen“ dauert jede Übung gleich lang.' });
    M('bewegung-kinder', 'musik', '🤸', 'Bewegungskarten', 'Hüpfen, strecken, toben.', { g, aud: 'k', lvl: false });
    M('fingeruebungen', 'musik', '🤲', 'Fingerübungen', 'Gehirnjogging mit den Händen.', { g, goals: [K, 'Koordination'] });
    M('koordination', 'musik', '🙆', 'Überkreuz und Koordination', 'Rechts und links, oben und unten.', { g, aud: 'sk', goals: [K, 'Koordination'] });
    M('ballrunde', 'musik', '🏐', 'Ballrunde', 'Wer den Ball hat, nennt …', { g, lvl: false, goals: [W] });
    M('mitmachgeschichten', 'musik', '🎭', 'Mitmachgeschichten', 'Bei jedem Stichwort machen alle eine Bewegung.', { g, lvl: false, solveLabel: 'Bewegungen zeigen', how: 'Zuerst die Bewegungen vereinbaren (sie stehen unter „Bewegungen zeigen“). Dann die Geschichte langsam vorlesen, bei jedem Stichwort machen alle mit.' });
    M('pantomime', 'musik', '🙊', 'Pantomime', 'Begriff verdeckt, nur eine Person sieht ihn.', { g, aud: 'sk', srcK: 'pantomime-kinder', hidden: true, lvl: false, solveLabel: 'Begriff aufdecken', goals: [F] });
    M('atmen', 'musik', '🌬️', 'Atmen und Entspannen', 'Ein ruhiger Kreis führt durch den Atem.', { g, render: T.atmen, opts: [seg('in', 'Einatmen (Sekunden)', [[3, '3'], [4, '4'], [5, '5']], 4), seg('out', 'Ausatmen (Sekunden)', [[4, '4'], [6, '6'], [8, '8']], 6)] });

    /* ---------- Werkzeuge ---------- */
    M('wuerfel', 'werk', '🎲', 'Würfel', 'Ein Würfel oder mehrere, mit Augen oder Zahlen.', { render: T.wuerfel, noplan: true, opts: [seg('n', 'Wie viele Würfel?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], 1), seg('sides', 'Seiten', [[4, '4'], [6, '6'], [8, '8'], [10, '10'], [12, '12'], [20, '20']], 6), seg('face', 'Anzeige', [['augen', 'Augen'], ['zahl', 'Zahlen']], 'augen')] });
    M('timer', 'werk', '⏳', 'Timer und Sanduhr', 'Groß, mit Gong am Ende.', { render: T.timer, noplan: true });
    M('werdran', 'werk', '👉', 'Wer ist dran?', 'Zieht einen Namen, jede und jeder kommt einmal dran.', { render: T.werdran, noplan: true });
    M('gruppen', 'werk', '👥', 'Gruppen einteilen', 'Teilt die Runde zufällig auf.', { render: T.gruppen, noplan: true, opts: [seg('n', 'Wie viele Gruppen?', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], 2)] });
    M('punkte', 'werk', '🏆', 'Punktetafel', 'Punkte für Gruppen zählen.', { render: T.punkte, noplan: true, aud: 'sk' });
    M('bingo', 'werk', '🎱', 'Bingo', 'Zahlen ziehen ohne Wiederholung, mit Tafel und Ansage.', { render: T.bingo, opts: [seg('max', 'Zahlen', [[75, '1 bis 75 (B I N G O)'], [90, '1 bis 90'], [50, '1 bis 50'], [30, '1 bis 30']], 75)] });
    M('rad', 'werk', '🎡', 'Glücksrad', 'Dreht über eigene Einträge oder eine Sammlung.', { render: T.rad, noplan: true });
    M('buchstabe', 'werk', '🅰️', 'Buchstabe ziehen', 'Ein zufälliger Buchstabe, ohne Wiederholung.', { render: T.buchstabe, noplan: true, opts: [{ k: 'alle', label: 'Schwierige Buchstaben', type: 'check', text: 'Auch Q, X und Y ziehen' }] });
    M('zahl', 'werk', '#️⃣', 'Zahl ziehen', 'Eine Zahl aus einem Bereich, ohne Wiederholung.', { make: G.zahl, lvl: false, noplan: true, nextLabel: 'Ziehen', opts: [seg('max', 'Zahlen von 1 bis', [[6, '6'], [10, '10'], [20, '20'], [49, '49'], [100, '100']], 10)] });
    M('muenze', 'werk', '🪙', 'Münze werfen', 'Kopf oder Zahl.', { make: G.muenze, lvl: false, noplan: true, nextLabel: 'Werfen' });
    M('janein', 'werk', '🤷', 'Ja oder Nein', 'Für schnelle Entscheidungen.', { make: G.janein, lvl: false, noplan: true, nextLabel: 'Fragen' });

    /** Alle Übungen: die eingebauten und die eigenen Sammlungen (als Kartenübung in ihrer Schublade) */
    SK.mods = () => list.concat(SK.db.all('c:').map(c => ({ id: 'own-' + c.id, d: SK.DRAWERS[c.rec.drawer] ? c.rec.drawer : 'wort', e: c.rec.icon || '⭐', name: c.rec.name, desc: c.layer === 'house' ? 'Vom Haus' : 'Eigene Übung', src: c.key, lvl: false, g: 'Eigenes', own: true })));
    SK.mod = id => SK.mods().find(m => m.id === id) || null;
    SK.builtinMods = list;
})();
