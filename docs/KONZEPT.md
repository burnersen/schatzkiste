# Schatzkiste: Gesamtkonzept

Ein großer Werkzeugkasten für Beschäftigung und Gedächtnistraining. Für Gruppenrunden, Senioren, Familie.
Eine einzige PWA, läuft offline, alles Eigene bleibt auf dem Gerät.

Stand: 28.11.2026, Entwurf zur Freigabe.

## 1. Grundentscheidung: neu bauen, Drehsel bleibt

Drehsel ist technisch sauber, aber alles muss dort durch dieselbe Mechanik: Liste rein, Rad dreht, Ergebnis raus.
Für Glücksrad, Bingo und Lose ist das perfekt. Für Gedächtnistraining passt es nicht, denn da braucht jede Übung
ihre eigene Form: Karten zum Blättern, Merklisten zum Verdecken, Aufgaben mit Schwierigkeitsgrad, Paare zum Aufdecken.

Deshalb:

- **Schatzkiste wird eine eigene App**, in der jede Übung ein eigenes kleines Modul ist.
- **Drehsel bleibt, wie es ist**, als Spezialist fürs Drehen und Losen.
- **Übernommen wird, was sich bewährt hat:** Aufbau (index.php plus app/), Installer in einer Datei, Release per Knopfdruck,
  Offline-HTML, Schriften, Service Worker, Kontrast-Automatik, PDF-Druck, das Textformat für Listen
  und die Inhalte selbst (Sprichwörter, Erinnerungsfragen, Sitzgymnastik, Lieder, Reime, Begriffe).

## 2. Leitlinien

1. **Drei Tipps bis zur Übung.** Startseite, Schublade, Übung. Mehr Ebenen gibt es nicht.
2. **Jede Übung sieht gleich aus.** Großer Inhalt in der Mitte, unten immer dieselben Knöpfe: Zurück, Lösung, Weiter.
3. **Lesbar von hinten im Raum.** Inhalt wird randvoll eingepasst, Großschrift per Schalter, Kontrast mindestens 7 : 1.
4. **Nichts wiederholt sich zu früh.** Jede Übung zieht ohne Zurücklegen, bis alles einmal dran war.
5. **Alles ist anpassbar.** Jeder Eintrag lässt sich ändern, ausblenden, löschen, eigene kommen dazu.
6. **Kein Ballast.** Kein Framework, kein Build-Schritt, keine Konten, keine Tracker, nichts von fremden Servern.

## 3. Navigation

**Startseite** mit sechs Schubladen als große Kacheln, darüber Suche, Favoriten und "Zuletzt benutzt".
Dazu der Knopf **Überrasch mich**, der eine zufällige Übung öffnet.

| Schublade | Inhalt |
|---|---|
| Wörter und Sprache | Sprichwörter, Redewendungen, Reime, Wortspiele |
| Rechnen und Knobeln | Kopfrechnen, Zahlenreihen, Schätzen, Rätsel |
| Merken und Konzentrieren | Merklisten, Paare finden, Was fehlt? |
| Erzählen und Erinnern | 3 Wörter Geschichte, Gesprächskarten, Erinnerungskarten |
| Musik und Bewegung | Lieder, Sitzgymnastik, Fingerübungen, Entspannung |
| Werkzeuge | Würfel, Timer, Wer ist dran?, Punktetafel |

**Der Rahmen jeder Übung:**

- oben: Zurück, Name der Übung, Stern (Favorit), Regler (Anpassen), Vollbild
- Mitte: der Inhalt, so groß wie möglich
- unten: Zurück, **Lösung zeigen**, **Weiter** (auch per Wischen, Leertaste, Pfeiltasten, Präsentations-Klicker)
- auf Wunsch: Sanduhr, Vorlesen, Zähler "7 von 120"

**Vollbild für die Runde:** nur noch Inhalt, Bildschirm bleibt an, Antippen geht weiter.

## 4. Module

Pflicht aus der Anforderung ist mit ★ markiert, der Rest sind meine Vorschläge.

### Wörter und Sprache
- ★ **Sprichwörter ergänzen** (Anfang steht da, Ende auf Klick)
- ★ **Redewendungen erklären** (Was bedeutet "die Flinte ins Korn werfen"? Mit Erklärung und Herkunft)
- ★ **Reimfamilien** (Haus, Maus, Laus, raus ...: Wort zeigen, Runde sammelt, Lösung zeigt die Familie)
- **Verdrehte Sprichwörter** (zwei vermischt, welche waren es?)
- **Zwillingswörter** (Salz und ..., Hänsel und ..., Pech und ...)
- **Gegensätze** und **Oberbegriffe** (Apfel, Birne, Pflaume sind ...)
- **Brückenwörter** (Haus ? Schloss: gesucht ist TÜR)
- **Buchstabensalat** (LEFAP wird APFEL, Länge einstellbar)
- **Wortkette, ABC-Runde, Stadt-Land-Fluss** (Buchstabe und Kategorie)
- **Teekesselchen** (Wörter mit zwei Bedeutungen)
- **Wörter finden** (aus einem langen Wort möglichst viele kleine bilden)

### Rechnen und Knobeln
- ★ **Kopfrechnen** (Plus, Minus, Mal, Geteilt, gemischt; Zahlenraum 10, 20, 100, 1000; immer frisch erzeugt)
- ★ **Zahlenreihen** (2, 4, 8, 16, ? in drei Stufen, erzeugt statt aus einer Liste)
- ★ **Schätzfragen** (Wie hoch ist der Kölner Dom? Mit Lösung und kleinem Zusatzwissen)
- ★ **Denk und Logikrätsel**, dazu **Scherzfragen**
- **Rechenkette** (Starte mit 7, plus 5, mal 2 ... Schritt für Schritt eingeblendet)
- **Einkaufen** (drei Preise zusammenzählen, Wechselgeld ausrechnen)
- **Wahr oder falsch** und **Quiz** in Themen: Allgemeinwissen, Märchen, Tiere, Küche, Früher und heute

### Merken und Konzentrieren
- **Merkliste** (5 bis 12 Wörter ansehen, verdecken, gemeinsam aufzählen, aufdecken)
- **Was fehlt?** (Kim-Spiel: Gegenstände ansehen, einer verschwindet)
- **Paare finden** (Memory mit Symbolen oder Wortpaaren, 6 bis 24 Karten)
- **Zahlen merken** (Ziffernfolge wächst von Runde zu Runde)
- **Farbe oder Wort** (das Wort ROT steht in Blau da, sagt die Farbe)
- **Koffer packen** (die App merkt sich die Reihe und deckt zur Kontrolle auf)
- **Was passt nicht?** (vier Begriffe, einer tanzt aus der Reihe)

### Erzählen und Erinnern
- ★ **3 Wörter Geschichte** (eintippen oder ziehen, einzeln neu ziehbar, große Vollbildansicht)
- ★ **Gesprächskarten** (Themen zum Durchblättern: Kindheit, Schule, Beruf, Reisen, Feste, Essen ...)
- ★ **Erinnerungskarten** (Weißt du noch? Dinge und Gewohnheiten von früher)
- **Was wäre, wenn ...?** und **Entweder oder** (Berge oder Meer?)
- **Satzanfänge** (Am schönsten war es, als ...)
- **Kalenderblatt** (Heute ist ..., Jahreszeit, Bauernregel des Monats, Impuls des Tages. Gut für den Einstieg in die Runde)
- **Jahreskreis** (Karten passend zu Monat und Festen)

### Musik und Bewegung
- **Lieder ergänzen** (Zeile steht da, wie geht es weiter? Nur gemeinfreie Volkslieder, wegen Urheberrecht)
- **Liederrad** (Titel ziehen und ansingen)
- **Sitzgymnastik** (Übungskarten mit Sanduhr)
- **Fingerübungen und Gehirnjogging mit den Händen**
- **Atmen und Entspannen** (ruhiger Kreis, der im Atemtakt wächst)
- **Pantomime** (Begriff verdeckt, nur einer sieht ihn)

### Werkzeuge
- ★ **Würfel** (1 bis 6 Würfel, Augen oder Zahlen, Summe, auch Würfel mit 4, 8, 10, 12, 20 Seiten)
- **Timer und Sanduhr** (groß, mit Gong)
- **Wer ist dran?** und **Gruppen einteilen** (Namenslisten je Gruppe)
- **Punktetafel** (Teams, plus und minus)
- **Buchstabe ziehen, Zahl ziehen, Münze, Ja oder Nein**
- **Stunde planen** (siehe 7.)

## 5. Technik

### Dateistruktur

```
index.php            Einstieg: liefert Seite, Dateien, Manifest und Service Worker aus
app/
  views/app.php      die eine HTML-Seite
  assets/
    core/            Rahmen der App, für alle Module gleich
      boot.js        Schrift und Farben setzen, bevor etwas flackert
      store.js       Speichern, Laden, Export, Import
      content.js     Inhalte laden, Eigenes darüberlegen, Ziehen ohne Wiederholung
      i18n.js        Übersetzung
      ui.js          Startseite, Rahmen einer Übung, Fenster, Vollbild, Einpassen
      edit.js        Inhalte bearbeiten (ein Editor für alle Listen)
    modules/         eine Datei pro Übungsart, z. B. karten.js, rechnen.js, wuerfel.js, merkliste.js
    lang/en.js       Übersetzung der Bedienung
    fonts/           Atkinson Hyperlegible, Lexend (WOFF2, mit Lizenz)
    app.css, sw.js, icons
  content/
    de/              Inhalte, eine Textdatei pro Sammlung: sprichwoerter.txt, reime.txt ...
    en/              später
  lib/               PHP: Kopfzeilen, Updates, später Sync
tools/               Release bauen, Inhalte prüfen, Tests
```

### Module

Jedes Modul meldet sich mit einer kleinen Beschreibung an: Name, Symbol, Schublade, welche Sammlung, welche Darstellung.
Viele Übungen sind dieselbe Darstellung mit anderem Inhalt. Sprichwörter, Redewendungen, Schätzfragen, Gesprächskarten
und Sitzgymnastik sind alle "Karte mit Lösung". Es gibt deshalb nur etwa zehn Darstellungen, aber über vierzig Übungen.
Eine neue Übung ist oft nur eine neue Textdatei plus fünf Zeilen Anmeldung.

Darstellungen: Karte (mit oder ohne Lösung), Mehrfach (3 Wörter), Generator (Rechnen, Zahlenreihen), Merkliste,
Paare, Folge (Zahlen merken, Rechenkette), Würfel, Timer, Tafel (Punkte), Namen (Wer ist dran, Gruppen).

### Inhalte

Textformat wie in Drehsel, weil es sich von Hand pflegen und aus Excel einfügen lässt:

```
[sprichwoerter] Sprichwörter
Morgenstund hat ... | Gold im Mund
Wer anderen eine Grube gräbt, ... | fällt selbst hinein #leicht
```

Eine Zeile pro Eintrag, hinter `|` die Lösung, optional ein zweites `|` für eine Erklärung, `#leicht #mittel #schwer`
für die Stufe, weitere `#schlagworte` für Themen wie `#winter`.

### Eigene Inhalte

Die mitgelieferten Dateien werden nie verändert. Was der Nutzer tut, liegt als eigene Schicht darüber:

- **hinzugefügt** (eigene Einträge, eigene Sammlungen, eigene Übungen)
- **geändert** (Eintrag mit eigenem Text überschrieben)
- **ausgeblendet** (Häkchen weg, wird nicht mehr gezogen, lässt sich zurückholen)

Vorteil: Ein Update bringt neue Inhalte mit, ohne Eigenes anzufassen. Und die Sicherung ist klein, weil sie nur das Eigene enthält.

### Speicherung

- **Auf dem Gerät:** IndexedDB für Inhalte, Favoriten und Spielstände, localStorage nur für Aussehen und Sprache.
  Alles hinter `store.js`, die Module wissen nicht, wo es liegt.
- **Export und Import:** eine JSON-Datei mit Versionsnummer. Import fragt: zusammenführen oder ersetzen?
  Einzelne Sammlungen lassen sich auch als Textdatei teilen.
- **Server (später, freiwillig):** kleine PHP und SQLite Lösung ohne Konto. Das Gerät bekommt einen Koffer-Code,
  lädt seine Sicherung hoch, ein anderes Gerät holt sie mit dem Code ab. Kein Name, keine E-Mail.

### PWA und offline

Manifest, Apple Touch Icons, eigenständige Darstellung ohne Browserleisten. Der Service Worker holt beim ersten Besuch
die ganze App samt Schriften und allen Inhalten und startet danach aus dem Vorrat. Neue Version: einmal frisch holen,
alten Vorrat wegräumen, Hinweis "Neue Version da".

### Schrift und Aussehen

Atkinson Hyperlegible als feste Schrift (für Sehschwäche entworfen), Lexend als Alternative, beide lokal.
Schalter für Großschrift in drei Stufen, GROSSBUCHSTABEN auf Wunsch, hell, dunkel und "Gelb auf Schwarz".
Ruhiges Layout: eine Akzentfarbe je Schublade, viel Weißraum, Tippflächen mindestens 56 Pixel.

### Mehrsprachigkeit

Von Anfang an vorbereitet, umgesetzt wird erst einmal nur Deutsch:

- Kein fester Text im Code, alles läuft durch `t('...')`.
- Bedienung: eine Datei pro Sprache in `lang/`. Fehlt ein Eintrag, bleibt er deutsch.
- Inhalte: ein Ordner pro Sprache in `content/`. Sammlungen sind nicht übersetzt, sondern je Sprache eigen,
  denn Sprichwörter und Reime lassen sich nicht übersetzen.
- Sprachabhängiges wie Alphabet, Zahlwörter und Datumsformat steht in der Sprachdatei, nicht im Code.
- Eigene Inhalte merken sich ihre Sprache.

## 6. Qualität

- Prüfskripte in `tools/`: Inhalte (doppelte Einträge, fehlende Lösungen), Übersetzung, Logik der Generatoren.
- GitHub Actions prüft bei jedem Push, Release per Knopfdruck baut Installer, ZIP und Offline-HTML.
- Getestet wird im echten Browser in Handy, Tablet und Beamer-Format.

## 7. Bonus: Stunde planen

Für mich das Herzstück für den Alltag in der Betreuung. Man stellt sich eine Runde zusammen, etwa:
Kalenderblatt, 5 Sprichwörter, Sitzgymnastik 5 Minuten, 10 Rechenaufgaben, 3 Wörter Geschichte, Lied zum Schluss.
Die App führt dann Schritt für Schritt durch. Dazu fertige Vorlagen (30 Minuten, 45 Minuten, Thema Herbst)
und "Runde würfeln", das eine ausgewogene Stunde vorschlägt.

## 8. Fahrplan

| Stufe | Inhalt | Ergebnis |
|---|---|---|
| 1. Grundgerüst | Rahmen, PWA, Schrift, Einstellungen, Speicher, Export und Import, Sprachgerüst, Release-Ablauf, dazu Würfel und Timer | installierbare App, läuft offline |
| 2. Pflichtteil | Karte mit Lösung, Editor, Sprichwörter, Redewendungen, Rechnen, Zahlenreihen, Schätzen, Rätsel, 3 Wörter, Reime, Gesprächskarten | alle 8 Punkte der Anforderung erfüllt, Version 1.0 |
| 3. Gedächtnis | Merkliste, Paare, Was fehlt?, Zahlen merken, Farbe oder Wort, Wortspiele | Version 1.1 |
| 4. Runde | Musik und Bewegung, Kalenderblatt, Quiz, Namen und Gruppen, Punktetafel | Version 1.2 |
| 5. Komfort | Stunde planen, Suche, Drucken als PDF | Version 1.3 |
| 6. Server | Koffer-Code mit PHP und SQLite | Version 1.4 |
| 7. Englisch | Bedienung und englische Inhalte | Version 2.0 |

Inhalte wachsen in jeder Stufe mit. Ziel für Version 1.0: mindestens 300 Sprichwörter und Redewendungen,
150 Schätzfragen und Rätsel, 80 Reimfamilien, 300 Gesprächs und Erinnerungskarten, 500 Wörter für die Geschichten.

---

# Erweiterung vom 28.11.2026: mehr Übungen, mehr Material, Biografie, Kinder, Haus-Server

## 9. Fachlicher Unterbau

Die Übungen folgen dem, was sich in der Praxis bewährt hat:

- **Ganzheitliches Gedächtnistraining** mit seinen Trainingszielen: Wahrnehmung, Konzentration, Merkfähigkeit,
  Wortfindung, Formulierung, assoziatives Denken, logisches Denken, Strukturieren, Urteilsfähigkeit,
  Fantasie und Kreativität, Denkflexibilität. Jede Übung bekommt ihre Ziele als Schlagwort, man kann danach filtern.
- **10 Minuten Aktivierung:** kurze Einheiten, die das Langzeitgedächtnis über Vertrautes ansprechen
  (Sprichwörter, Lieder, Gedichte, Gegenstände von früher).
- **Biografiearbeit und Erinnerungspflege:** offene Fragen ohne Richtig und Falsch, entlang der Lebensphasen.
- **Bewegung plus Denken** (wie im MAKS Ansatz): jede Stunde mischt Kopf, Körper, Gespräch und Gemeinschaft.

Grundsatz bei Demenz: **fehlerfrei**. Niemand wird abgefragt, es gibt keine Punkte und kein "Falsch",
die Lösung ist immer nur ein Angebot.

## 10. Für wen: ein Schalter statt drei Apps

Oben auf der Startseite: **Senioren · Mit Demenz · Kinder · Alle**. Der Schalter stellt um:

| | Senioren | Mit Demenz | Kinder |
|---|---|---|---|
| Stufe | mittel bis schwer | leicht | leicht bis mittel |
| Inhalte | alles | Vertrautes, Kurzes, Altbekanntes | eigene kindgerechte Sammlungen |
| Tempo | Sanduhr möglich | keine Sanduhr, keine Punkte | Sanduhr und Punkte möglich |
| Ansprache | Sie oder ihr (einstellbar) | Sie oder ihr | du |

Wichtig: Senioren bekommen keine Kindertexte. Wo es passt, teilen sich beide dieselbe Übung mit eigener Sammlung
(Tierkinder, Reime, Märchen, Rechnen). Jeder Eintrag trägt dafür `#senioren`, `#demenz` oder `#kinder`.

## 11. Weitere Übungen

Zusätzlich zu Abschnitt 4. Alles lässt sich mit den vorhandenen Darstellungen umsetzen.

**Langzeitgedächtnis und Vertrautes**
- Gedichte ergänzen (Goethe, Schiller, Busch, Morgenstern, Ringelnatz, alle gemeinfrei)
- Märchen raten (drei Hinweise, vom schweren zum leichten) und Märchen-Sätze ("Spieglein, Spieglein ...")
- Bauernregeln und Wetterregeln ergänzen
- Abzählreime, Kinderreime, Tischsprüche, Zungenbrecher
- Volksmund und alte Wörter (Was ist ein Trottoir, ein Backfisch, ein Schlüpfer?)
- Dinge von früher (Wozu brauchte man ein Waschbrett, eine Kaffeemühle, einen Kohlenkasten?)
- Alte Maße und Geld (Pfund, Schock, Dutzend, Groschen, Rechnen mit Mark und Pfennig)
- Vornamen von früher, Berufe von früher, ausgestorbene Berufe

**Wortfindung und Sprache**
- Nennt fünf ... (fünf Blumen, fünf Dinge im Kühlschrank), 200 Kategorien
- Silbenrätsel, Wortanfänge (Wörter mit Sonnen...), Wortenden (Wörter auf ...ung)
- Sätze bilden (aus drei Anfangsbuchstaben: M S K wird "Meine Schwester kocht")
- Vergleiche ergänzen (stark wie ..., schlau wie ..., arm wie ...)
- Tiere: Tierkinder, Tierlaute, Tierfamilien, Wer wohnt wo?
- Berufe raten (Wer benutzt Hobel und Leim?), Werkzeug zu Beruf
- Was koche ich? (Zutaten stehen da, Gericht ist gesucht), Küchen-ABC
- Was macht man damit? Was gehört zusammen? (Nadel und Faden, Topf und Deckel)
- Hauptstädte, Länder und Spezialitäten, Flüsse und Städte, Autokennzeichen

**Logik, Ordnen, Urteilen**
- Reihenfolgen ordnen (Kaffee kochen in sechs Schritten, Monate, vom Samen zum Brot)
- Was passt nicht? Was ist größer, schwerer, älter?
- Fehlergeschichte (kurzer Text mit eingebauten Fehlern, wer merkt es?)
- Alltagsfragen (Was tun, wenn der Strom ausfällt?), Früher oder heute?
- Uhr lesen (gezeichnete Uhr, wie spät ist es? Und: Stellt die Uhr auf halb vier)
- Geld zählen (Münzen und Scheine als Bild)
- Muster fortsetzen (Farben und Formen)

**Wahrnehmung und Konzentration**
- Symbol suchen (Wie viele Äpfel sind im Feld?), Stufe über Feldgröße
- Bilderrätsel mit Symbolen (Regen plus Schirm ergibt Regenschirm)
- Buchstaben zählen (Wie oft kommt das E im Satz vor?)
- Zwei Bilder, ein Unterschied (Symbolfelder)
- Merkgeschichte (kurze Geschichte vorlesen, danach Fragen dazu)
- Wörter rückwärts, Monate rückwärts, Zählen in Schritten

**Bewegung, Sinne, Gemeinschaft**
- Mitmachgeschichten (bei jedem "Regen" trommeln alle auf die Knie)
- Klatschrhythmen zum Nachmachen, Überkreuz-Übungen, Rechts und Links
- Sinneskarten (Was riecht nach Weihnachten? Wie fühlt sich Moos an?) mit Tipp, was man mitbringen kann
- Ballrunde (Wer den Ball hat, nennt ...), Begrüßungs und Abschlussrituale
- Gute Wünsche und Trinksprüche, Kompliment-Runde, Dankbarkeitsrunde

Bewusst nicht dabei: Geräusche raten und Fotos von früher. Beides braucht Ton und Bilddateien mit sauberen Rechten.
Das lässt sich später nachrüsten, eigene Bilder kann man dann selbst einfügen.

## 12. Gesprächsrunden und Biografie

Ein eigener Bereich **Gesprächsrunde**, gleichwertig neben dem Gedächtnistraining.

**Themenwelten.** Jeder Eintrag der ganzen App trägt Themen als Schlagwort. Wählt man ein Thema, etwa "Garten",
baut die App eine komplette Runde aus allem, was dazu da ist:

1. Einstieg: ein Impuls, ein Sprichwort oder ein Rätsel zum Thema
2. Erzählfragen: offen, vom Leichten zum Persönlichen
3. Biografische Fragen: Wie war das bei Ihnen?
4. Aktivierung: Wortsammlung, Quiz, Bewegung, Lied zum Thema
5. Sinnesimpuls: was man mitbringen und herumreichen kann
6. Abschluss: guter Wunsch, Lied oder Spruch

Geplant sind rund 60 fertige Themenwelten: Jahreszeiten und Monate, Feste (Weihnachten, Ostern, Erntedank,
Geburtstag, Hochzeit), Garten, Küche und Backen, Waschtag, Schule, Handwerk, Landwirtschaft, Einkaufen früher,
Reisen, Tiere, Wald, Meer, Wetter, Mode, Tanz und Musik, Kino und Radio, Auto und Eisenbahn, Sport, Heimat, Familie ...

**Lebensbuch.** Die Biografie entlang der Lebensphasen, je Phase 25 bis 40 Fragen:
Elternhaus, Kindheit und Spiele, Schulzeit, Jugend und Tanz, Lehre und Beruf, Liebe und Hochzeit, Familie und Kinder,
Wohnen und Haushalt, Essen und Trinken, Feste und Bräuche, Freizeit und Vereine, Reisen, Tiere, Glaube und Werte,
Heimat, Wandel der Technik, Stolz und Lebensweisheit.

**Behutsame Themen** (Krieg, Flucht, Verlust, Krankheit) sind eigens markiert und von Haus aus ausgeschaltet.
Wer sie einschaltet, bekommt einen kurzen Hinweis zur Gesprächsführung.

**Jedes beliebige Thema.** Man tippt ein Wort ein, zum Beispiel "Fahrrad". Die App sucht alles Passende
und ergänzt es mit rund 80 Universalfragen, die mit jedem Wort funktionieren ("Was fällt Ihnen zu Fahrrad zuerst ein?",
"Welche Erinnerung verbinden Sie damit?", "Wie war das früher, wie ist es heute?"). Dazu ABC-Sammlung,
Reimwörter und Wortfeld zum Thema. So entsteht zu wirklich jedem Wort eine Runde, die sich speichern lässt.

**Hilfen für die Leitung**, klein unter der Karte, abschaltbar: Nachfragen zum Vertiefen, Tipp für stille Teilnehmer.

**Keine Daten über Teilnehmer.** Die App speichert keine Lebensgeschichten einzelner Menschen. Das sind in der Pflege
besonders geschützte Daten und gehören in die Dokumentation des Hauses, nicht in eine Beschäftigungs-App.

## 13. Material: Umfang und Güte

Ziel sind **über 6.000 Einträge** in der deutschen Fassung. Richtwerte:

| Sammlung | Einträge |
|---|---|
| Sprichwörter, Redewendungen, Vergleiche, Zwillingswörter | 900 |
| Biografie und Gesprächsfragen (Lebensbuch, Themenwelten, Universalfragen) | 1.500 |
| Quiz, Wahr oder falsch, Schätzfragen | 800 |
| Rätsel, Scherzfragen, Logik, Was passt nicht?, Reihenfolgen | 500 |
| Wortspiele (Reimfamilien, Brückenwörter, Gegensätze, Oberbegriffe, Teekesselchen, Kategorien) | 900 |
| Vertrautes (Gedichte, Lieder, Märchen, Bauernregeln, Dinge und Wörter von früher) | 600 |
| Bewegung, Sinne, Mitmachgeschichten, Rituale | 300 |
| Wörter für Geschichten, Merklisten, Pantomime | 800 |
| Kinder (eigene Sammlungen) | 600 |

Rechnen, Zahlenreihen, Uhr, Geld, Symbolfelder und Buchstabensalat werden erzeugt und sind damit unbegrenzt.

Regeln für das Material:

- **Nichts doppelt.** Ein Prüfskript vergleicht alle Einträge über alle Sammlungen hinweg, auch bei anderer
  Schreibweise oder Satzstellung, und läuft bei jedem Push. Der Editor warnt auch bei eigenen Einträgen.
- **Fakten geprüft.** Quiz und Schätzfragen werden recherchiert und nur aufgenommen, wenn die Antwort eindeutig
  und haltbar ist (keine Rekorde, die nächstes Jahr veralten).
- **Rechte sauber.** Nur gemeinfreie Lieder und Gedichte, keine Schlagertexte, keine fremden Sammlungen abgeschrieben.
  Fragen, Rätsel und Karten schreibe ich selbst. So darf das ganze Paket frei weitergegeben werden.
- **Am Ende steht die ehrliche Zahl** in der App und im README, nicht der Richtwert.

## 14. Server: vom Koffer zum Haus

Zwei Stufen, beide freiwillig, die App läuft auch ganz ohne.

- **Koffer-Code (für eine Person):** Sicherung hochladen, auf dem zweiten Gerät mit dem Code abholen. Kein Konto.
- **Haus (für eine Einrichtung oder Firma):** Die Leitung meldet sich mit einem Passwort an und pflegt das **Hauspaket**:
  eigene Sammlungen, eigene Themenwelten, fertige Stundenpläne, Voreinstellungen (Schrift, Farben, Zielgruppe).
  Mitarbeitende tippen einmal den Haus-Code ein, bekommen das Paket aufs Gerät und danach jede Änderung von selbst,
  sobald Netz da ist. Offline läuft alles weiter. Eigenes der Mitarbeitenden bleibt daneben erhalten,
  auf Wunsch können sie Vorschläge ans Haus schicken.
- **Weitergabe an andere Einrichtungen:** jede Sammlung, jede Themenwelt und jeder Stundenplan lässt sich als
  Paket-Datei exportieren. Wer die App selbst hosten will, lädt eine einzige Installer-Datei hoch.
- **Technik:** PHP und SQLite, eine Datenbankdatei außerhalb des Web-Zugriffs, Passwort gehasht, Bremse gegen
  Ausprobieren von Codes, keine Cookies für Besucher, keine Daten über Teilnehmer.

## 15. Geänderter Fahrplan

Auf Wunsch wird alles in einem Zug gebaut, in dieser Reihenfolge und mit Zwischenständen auf GitHub:

1. Grundgerüst, PWA, Schrift, Speicher, Export und Import, Sprachgerüst, Zielgruppen-Schalter
2. Alle Darstellungen und der Editor
3. Alle Übungen aus Abschnitt 4 und 11
4. Gesprächsrunde, Themenwelten, Lebensbuch, beliebiges Thema
5. Stunde planen, Suche, Drucken
6. Server mit Koffer-Code und Haus
7. Material auffüllen und prüfen, Tests, README, Release 1.0

Englisch bleibt vorbereitet, wird aber nicht gefüllt.
