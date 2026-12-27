# cashfather.games

The website of CASH FATHER, a property game across the world's cities. Plain HTML, served by GitHub Pages at https://cashfather.games.

The pages are in 30 languages, each under an address of its own (English at the root, the others in folders such as /tr/ and /ja/), and are written by a script: do not edit them by hand.

- `_kur/metin/<language>.txt`: the texts, one line each
- `_kur/sablon/`: the page templates
- `_kur/adlar.json`: the names and words taken from the game
- `_kur/kartlar.json`: the sixteen cards of the game, their names and effects
- `styles.css`, `main.js`: the look (day and night) and the few moving parts of every page
- `python _kur/kur.py`: writes every page, `sitemap.xml` and the forwarding pages of the old addresses; `--check` only checks the texts
