# Projektstand Schatzkiste

Übergabe für den nächsten Chat oder die nächste Person am Code. Zuerst lesen, dann `ANLEITUNG.md` (Aufbau, Prüfen) und `docs/KONZEPT.md`.

## Zweck

Werkzeugkasten für Beschäftigung, Gedächtnistraining und Gesprächsrunden mit Senioren, Menschen mit Demenz, Kindern und Familien. Läuft im Browser, als App auf dem Gerät und offline. Wird in der Runde vor allem per AirPlay auf den Fernseher gespiegelt. **Die Darstellung dort ist das Wichtigste.**

## Technik

- PHP 7.4+ liefert nur aus (dazu Konten und Abgleich mit SQLite), die App ist einfaches JavaScript ohne Framework, ohne Build-Schritt, ohne fremde Server.
- Namensraum `SK`. Alle Texte der Bedienung laufen durch `SK.t()`.
- Inhalte sind Textdateien: `app/content/de.*.txt`, Format siehe `ANLEITUNG.md`. Gelesen wird alphabetisch, der **erste** Kopf einer Sammlung bestimmt Name und Schlagworte. In Nachschub-Dateien muss der Kopf deshalb gleich lauten. Neue Symbole (Emojis) gehören nach `de.zusatz-symbole.txt`, die Reihenfolge entscheidet dort über die Kennungen.
- Version steht in `index.php` (`SK_VERSION`). Ein Tag wie `1.4.0` baut das Release per GitHub Actions.
- **Installationen holen sich das neueste Release von selbst** (höchstens alle 15 Minuten). Ein Release muss also sitzen.

## Stand

Version 1.4.0. Der genaue Commit ist der mit dem Tag `1.4.0`.

Neu in 1.4.0:

- Übungen neu aufgebaut: Inhalt nutzt fast die ganze Fläche, eine schmale Leiste unten statt Kopfzeile und großer Knöpfe (`ui.js`, `app.css`).
- Vollbild zeigt nur den Inhalt, der kleine Pfeil unten rechts holt die Leiste für 7 Sekunden.
- Silbentrennung für lange Wörter (`hyph.js`), lange Geschichten auf mehrere Seiten (`ui.pages`), Mindestschrift (`ui.readable`).
- Frage und Lösung teilen sich die Fläche so auf, dass beide am größten werden (neben- oder übereinander).
- Schlusskarte, wenn ein Stapel oder Generator durch ist (`SK.drawAsk` in `content.js`, `ui.endCard` in `ui.js`).
- Über 2.100 neue Einträge in `de.nachschub-*.txt` und `de.zusatz-symbole.txt`, jetzt 15.336 in 231 Sammlungen.
- Druck: In sehr großer Schrift mit mehreren Spalten konnte Text unten aus dem Blatt laufen, behoben (`print.js`).

## Entscheidungen und warum

- **Lieber trennen als verkleinern.** Getrennt wird nur, wenn die Schrift sonst klein bliebe und das Trennen spürbar etwas bringt, bevorzugt an der Wortfuge.
- **Bedienung darf klein sein,** sie ist nur für die Leitung. Alles für die Runde muss vom Sessel aus lesbar sein.
- **Nie stillschweigend von vorn.** Neue Übungen, die etwas ziehen, sollen `SK.drawAsk` und die Schlusskarte benutzen.
- **Ältere iPads:** keine Lookbehind-Ausdrücke in regulären Ausdrücken, `:has()` nie zusammen mit anderen Selektoren in einer Regel.
- Nur gemeinfreie Lieder und Gedichte.

## Darf nicht unbeabsichtigt verändert werden

- Eigene Inhalte und Einstellungen auf den Geräten (Speicherformat `sk_…`, `store.js`) und der Abgleich.
- Vorhandene Einträge in den ursprünglichen Inhaltsdateien: Die Kennung hängt am Text, eigene Änderungen und Ausblendungen hängen an der Kennung.
- Update-Weg, Konten, `data/`.
- Demenz-Modus: keine Sanduhr, keine Punkte. Behutsame Themen sind von Haus aus aus.

## Prüfen vor einem Release

```
node tools/check-content.js de --stats
node tools/test-logic.js
node tools/test-api.js
node tools/check-i18n.js
php tools/build-release.php
```

Dazu im Browser ansehen: 1920×1080 im Vollbild (Fernseher), 1180×820 (iPad), 390×844 und 844×390 (Handy).

## Bekannt und offen

- Koffer packen mit über 20 Dingen: Auf dem iPad wird die Liste in der Lösung klein, weil alles auf eine Seite muss.
- Das Spiegeln auf einen echten Apple TV ist nicht automatisch prüfbar, nur die Fernsehauflösung im Browser.
- Weitere Sprachen sind vorbereitet, aber nicht gefüllt.

## Nächste Schritte

1. Rückmeldung aus einer echten Runde am Fernseher sammeln.
2. Danach Feinschliff an Schriftgrößen (`ui.readable`, `comfy` in `ui.fit`) oder an der Dauer der Leiste (`ui.controls`).

## Vorgaben

Deutsch, locker und ohne Gedankenstriche. Gezielte, kleine Änderungen. Immer vollständige Releases mit Version, Hinweisen und Doku. Der Rückweg zur vorigen Version muss bleiben.
