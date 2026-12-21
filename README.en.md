# Schatzkiste

[Deutsch](README.md) · **English**

**A toolbox for activities, memory training and conversation rounds** with seniors, people with dementia, children and families. Free, no ads, no trackers. Open it in the browser, add it to the home screen, and it keeps working offline.

At the moment the app and its content are **German only**: 99 exercises and tools, 15,336 entries, 121 conversation themes and a biography section. The code is prepared for further languages: every interface text goes through a translation function, and content lives in one set of text files per language.

To add a language:

1. Run `node tools/check-i18n.js --template` and translate the generated file as `app/assets/i18n-xx.js`.
2. Add content as `app/content/xx.*.txt`. Proverbs and rhymes cannot be translated, so each language needs its own collections. The format is described in the German guide, [ANLEITUNG.md](ANLEITUNG.md#eigene-inhalte).

Self-hosting needs PHP 7.4 or newer, and `pdo_sqlite` if you want accounts. Upload `schatzkiste-install.php` from the [latest release](../../releases/latest) and open it in the browser.

Licence: GNU AGPL v3.
