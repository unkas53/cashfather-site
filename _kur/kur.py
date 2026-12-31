"""Builds cashfather.games: every page once in each of Steam's 30 languages.

    python _kur/kur.py            writes the pages, sitemap.xml and the old addresses' forwarding pages
    python _kur/kur.py --check    only says what a language's texts lack

sablon/ holds the pages with {{key}} where a text stands, metin/<code>.txt the texts of one language ("key=text", the keys of en.txt).
English is served at the root and is what a visitor without a language of their own gets; every other language has its folder (/tr/, /de/ ...).
A new patch note: add it to sablon/updates.html and its texts to all metin/ files, then run this again.
"""
import html, io, json, os, re, sys

K = os.path.dirname(os.path.abspath(__file__)); W = os.path.dirname(K)
SITE = "https://cashfather.games"
VERSION = "28"        # of styles.css, noscript.css, main.js and table.js: raise it when one of them changes
CHANGED = "2026-12-31"

# code of the texts, folder, lang=, hreflangs, Open Graph's locale, the language's own name, short name on the key, group of letters
LANGS = [
    ("tr", "tr", "tr", ["tr"], "tr_TR", "Türkçe", "TR", "latin"),
    ("en", "", "en", ["en", "x-default"], "en_US", "English", "EN", "latin"),
    ("id", "id", "id", ["id"], "id_ID", "Bahasa Indonesia", "ID", "latin"),
    ("cs", "cs", "cs", ["cs"], "cs_CZ", "Čeština", "CS", "latin"),
    ("da", "da", "da", ["da"], "da_DK", "Dansk", "DA", "latin"),
    ("de", "de", "de", ["de"], "de_DE", "Deutsch", "DE", "latin"),
    ("es", "es", "es", ["es"], "es_ES", "Español (España)", "ES", "latin"),
    ("esla", "es-419", "es-419", ["es-419", "es-MX", "es-AR", "es-CO", "es-CL", "es-PE"], "es_LA", "Español (Latinoamérica)", "ES", "latin"),
    ("fr", "fr", "fr", ["fr"], "fr_FR", "Français", "FR", "latin"),
    ("it", "it", "it", ["it"], "it_IT", "Italiano", "IT", "latin"),
    ("hu", "hu", "hu", ["hu"], "hu_HU", "Magyar", "HU", "latin"),
    ("nl", "nl", "nl", ["nl"], "nl_NL", "Nederlands", "NL", "latin"),
    ("no", "no", "nb", ["no", "nb"], "nb_NO", "Norsk", "NO", "latin"),
    ("pl", "pl", "pl", ["pl"], "pl_PL", "Polski", "PL", "latin"),
    ("ptbr", "pt-br", "pt-BR", ["pt-BR"], "pt_BR", "Português (Brasil)", "PT", "latin"),
    ("pt", "pt", "pt-PT", ["pt"], "pt_PT", "Português (Portugal)", "PT", "latin"),
    ("ro", "ro", "ro", ["ro"], "ro_RO", "Română", "RO", "latin"),
    ("fi", "fi", "fi", ["fi"], "fi_FI", "Suomi", "FI", "latin"),
    ("sv", "sv", "sv", ["sv"], "sv_SE", "Svenska", "SV", "latin"),
    ("vi", "vi", "vi", ["vi"], "vi_VN", "Tiếng Việt", "VI", "viet"),
    ("el", "el", "el", ["el"], "el_GR", "Ελληνικά", "EL", "slav"),
    ("bg", "bg", "bg", ["bg"], "bg_BG", "Български", "BG", "slav"),
    ("ru", "ru", "ru", ["ru"], "ru_RU", "Русский", "RU", "slav"),
    ("uk", "uk", "uk", ["uk"], "uk_UA", "Українська", "UK", "slav"),
    ("ar", "ar", "ar", ["ar"], "ar_AR", "العربية", "AR", "arab"),
    ("th", "th", "th", ["th"], "th_TH", "ไทย", "TH", "thai"),
    ("ja", "ja", "ja", ["ja"], "ja_JP", "日本語", "JA", "japan"),
    ("ko", "ko", "ko", ["ko"], "ko_KR", "한국어", "KO", "korea"),
    ("zhs", "zh-hans", "zh-Hans", ["zh-Hans", "zh"], "zh_CN", "简体中文", "简", "china"),
    ("zht", "zh-hant", "zh-Hant", ["zh-Hant"], "zh_TW", "繁體中文", "繁", "taiwan"),
]

# Google Fonts' families for each group of letters: the asked families, the heading's family and weight, the text's family, the heading's line height.
# The game's own face is Besley; Google's has no Cyrillic, Greek or Vietnamese letters, so those two alphabets take the game's file (yazi/).
BESLEY, FIGTREE, COMMISSIONER = "Besley:wght@800", "Figtree:wght@500;600;700", "Commissioner:wght@500;600;700"
FONTS = {
    "latin": ([BESLEY, FIGTREE], '"Besley", "Besley Site", Rockwell, Georgia, serif', 800, '"Figtree", system-ui, sans-serif', 1.08),
    "viet": ([BESLEY, FIGTREE, "Bitter:wght@800", COMMISSIONER], '"Bitter", Georgia, serif', 800, '"Commissioner", system-ui, sans-serif', 1.22),
    "slav": ([BESLEY, FIGTREE, COMMISSIONER], '"Besley Site", Georgia, serif', 800, '"Commissioner", system-ui, sans-serif', 1.1),
    "arab": ([BESLEY, FIGTREE, "El+Messiri:wght@700", "Cairo:wght@500;600;700"], '"El Messiri", "Segoe UI", serif', 700, '"Cairo", "Segoe UI", system-ui, sans-serif', 1.35),
    "thai": ([BESLEY, FIGTREE, "Noto+Serif+Thai:wght@800", "Sarabun:wght@500;600;700"], '"Noto Serif Thai", "Leelawadee UI", serif', 800, '"Sarabun", "Leelawadee UI", system-ui, sans-serif', 1.4),
    "japan": ([BESLEY, FIGTREE, "Shippori+Mincho+B1:wght@800", "Noto+Sans+JP:wght@500;700"], '"Shippori Mincho B1", "Yu Mincho", serif', 800, '"Noto Sans JP", "Yu Gothic UI", system-ui, sans-serif', 1.25),
    "korea": ([BESLEY, FIGTREE, "Hahmlet:wght@800", "Noto+Sans+KR:wght@500;700"], '"Hahmlet", "Batang", serif', 800, '"Noto Sans KR", "Malgun Gothic", system-ui, sans-serif', 1.25),
    "china": ([BESLEY, FIGTREE, "Noto+Serif+SC:wght@900", "Noto+Sans+SC:wght@500;700"], '"Noto Serif SC", "SimSun", serif', 900, '"Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif', 1.22),
    "taiwan": ([BESLEY, FIGTREE, "Noto+Serif+TC:wght@900", "Noto+Sans+TC:wght@500;700"], '"Noto Serif TC", "PMingLiU", serif', 900, '"Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif', 1.22),
}
# how wide a heading's letter is beside Besley's
WIDE = {"latin": 1, "viet": .86, "slav": 1.04, "arab": .62, "thai": .8, "japan": 1.28, "korea": 1.2, "china": 1.28, "taiwan": 1.28}
DAY, NIGHT = "#d8d2d8", "#1c1f45"   # the sky, which phones take for the browser's own edge
WINNER = 8   # how many of Besley's letters fit on a line beside the winner in the little game

PAGES = [("home", ""), ("play", "play/"), ("updates", "updates/"), ("press", "press/"), ("privacy", "privacy/")]
TITLES = {"press": ("t2", "d2"), "updates": ("t3", "d3"), "privacy": ("t4", "d4"), "play": ("t5", "d5")}
WHO = ["ece", "baron", "ada", "deniz", "leyla", "aras", "kaan", "necdet"]   # s1 to s8 are their lines
# The home page is the game's own table: a press on a place flies the camera there (table.js) and opens its window.
# Each place: its window's id, its name's text, its picture, where its sign stands on the picture of the table (parts of its width and height), the sign hangs under its point
PLACES = [("how", "k1", "kitap", .505, .80, False), ("characters", "m1", "kisiler", .485, .605, True), ("cards", "cards", "kart", .502, .215, False),
          ("news", "k3", "otel", .335, .555, False), ("help", "m2", "kilit", .232, .40, False), ("discord", "", "mektup", .765, .40, False)]
# The eight as they stand on the table, where their names hang, their seats' colours, and the text of the thing each is never without
CAST = [("aras", .045, .232, "#7b3fb0", "m25"), ("kaan", .155, .224, "#2a9348", "m26"), ("deniz", .268, .232, "#2b5fc4", "m23"), ("necdet", .382, .232, "#d8262c", "m27"),
        ("baron", .5, .232, "#b57f08", "m21"), ("ece", .608, .232, "#d63b72", "m20"), ("leyla", .722, .232, "#c95a0c", "m24"), ("ada", .835, .224, "#0f8d84", "m22")]
PLAYED = ("missile", "airStrike", "demolish", "illegalFloor", "strike", "shield")   # the cards that are played on the table when pressed: video/masa/kart-<kind>.mp4
STEPS = 7   # of how to play: k6 to k19 are their titles and texts, video/masa/tur-<n>.mp4 their films
# The films: file, cover, title, seconds, the text that describes it to search engines
FILMS = [("trailer", "fragman", "h13", 56, "x4"), ("mix", "karisik", "f1", 63, ""), ("gameplay-short", "son-tur", "f2", 78, ""), ("gameplay", "oynanis", "h15", 241, "x5")]
FILMED = "2026-12-28"
ICONS = dict(line.split("=", 1) for line in io.open(os.path.join(K, "sablon", "simgeler.txt"), encoding="utf-8").read().strip().split("\n"))
DISCORD = "https://discord.gg/yehFuUEX46"
MAIL = '<a href="mailto:destek@cashfather.games">destek@cashfather.games</a>'


def read(path):
    with io.open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    path = os.path.join(W, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def texts(code):
    out = {}
    for line in read(os.path.join(K, "metin", code + ".txt")).lstrip("\ufeff").split("\n"):
        if line.strip():
            key, _, value = line.partition("=")
            out[key.strip()] = value.strip()
    out.setdefault("h30", out["a5"])   # the pictures' heading: the menu's word, unless the language has a better one
    return out


ENGLISH = texts("en")
NAMES = json.loads(read(os.path.join(K, "adlar.json")))   # the characters' names and the game's own words, taken from the game's language files
CARDS = json.loads(read(os.path.join(K, "kartlar.json")))   # the sixteen cards: picture, colour, name and effect in every language, taken from the game's language files
HAVE = [l for l in LANGS if os.path.exists(os.path.join(K, "metin", l[0] + ".txt"))]


def check(code):
    """What is wrong with a language's texts: a missing or unknown key, a lost {place} or tag."""
    mine, bad = texts(code), []
    for key, en in ENGLISH.items():
        if not mine.get(key):
            bad.append("%s: %s is missing" % (code, key)); continue
        for what in (r"\{\w+\}", r"</?\w+>"):
            if sorted(re.findall(what, en)) != sorted(re.findall(what, mine[key])):
                bad.append("%s: %s %s | %s" % (code, key, re.findall(what, en), mine[key][:80]))
    return bad + ["%s: %s is unknown" % (code, k) for k in mine if k not in ENGLISH]


class Page:
    def __init__(self, lang, page, path):
        self.code, self.folder, self.lang, self.hreflangs, self.locale, self.own, self.short, self.group = lang
        self.page, self.path, self.t, self.names = page, path, texts(self.code), NAMES[self.code]
        self.home = "/" + (self.folder + "/" if self.folder else "")
        self.url = SITE + self.home + path
        self.dir = "rtl" if self.code == "ar" else "ltr"
        self.pic = "/img/" if self.code == "tr" else "/img/en/"

    def text(self, key, arg=None):
        value = self.t[key]
        if key == "dt":
            return value.replace("{0}", arg)
        if arg:                                             # a text with a December date in it
            return value.replace("{0}", self.text("dt", arg))
        if key == "h1" and self.group not in ("japan", "korea", "china", "taiwan", "thai"):
            return value.replace("<br>", " ")               # the title breaks where it fits; letters without spaces keep their break
        if key == "g17":
            return value.replace("{0}", MAIL)
        return re.sub(r"\{(\w+)\}", lambda m: self.names.get(m[1], m[0]), value)

    def fill(self, template):
        special = {"manchester": self.t["o6"].replace("{0}", self.names["manchester"]), "home": self.home, "pic": self.pic, "kit": "%.1f" % (os.path.getsize(os.path.join(W, "basin", "cash-father-press-kit.zip")) / 1e6), "scenes": "" if self.code == "tr" else "en/",
                   "mrent": "200 000" if self.code == "tr" else "100 000",   # what each language's picture of the little game's table says at Manchester
                   }
        if self.page == "home":
            special.update(places=self.places(), people=self.people(), persons=self.persons(), faces=self.faces(), steps=self.steps(), played=self.cards(True), cards=self.cards(False), films=self.films(), faq=self.faq(),
                           h1text=esc(self.text("h1").replace("<br>", "\n")).replace("\n", "&#10;"))

        def one(m):
            key, _, arg = m[1].partition(":")
            if key == "j":
                return json.dumps(self.word(arg), ensure_ascii=False)
            if key == "w":
                return self.word(arg)
            return special[key] if key in special else self.text(key, arg)
        page = re.sub(r"\{\{([^}]+)\}\}", one, template)
        return re.sub(r"(<h[1-3]>[^<]*)\bDiscord\b", r'\1<span lang="en">Discord</span>', page)   # Turkish capitals would make it "DİSCORD"

    def word(self, key):
        """A word of the preview: the site's own text, or the game's word under the same name."""
        return self.t[key] if key in self.t else self.names[key]

    # ---------- the parts of the home page that are made from lists ----------
    def place(self, key):
        return self.t[key] if key in self.t else self.names[key] if key else '<span lang="en">Discord</span>'   # Turkish capitals would make it "DİSCORD"

    def places(self):
        return "".join('<a class="pin%s" href="#%s" data-go="%s" data-x="%s" style="left:%.1f%%;top:%.1f%%"><img src="/img/ui/i-%s.webp" alt="" width="200" height="200">%s</a>'
                       % (" up" if up else "", i, i, x, x * 100, y * 100, icon, self.place(key)) for i, key, icon, x, y, up in PLACES)

    def people(self):
        return "".join('<button class="who" type="button" data-who="%d" style="left:%.1f%%;top:%.1f%%;--c:%s">%s</button>' % (i, x * 100, y * 100, colour, self.names[w]) for i, (w, x, y, colour, _) in enumerate(CAST))

    def persons(self):
        return "\n      ".join('<article class="person" data-name="%s"><h3>%s</h3><p>%s</p><dl><dt>%s</dt><dd>%s</dd></dl></article>'
                               % (esc(self.names[w]), self.names[w], self.text("q").replace("{0}", self.t["s%d" % (WHO.index(w) + 1)]), self.t["m19"], self.t[thing]) for w, _, _, _, thing in CAST)

    def faces(self):
        return "".join('<button type="button" data-who="%d" aria-pressed="false" aria-label="%s" style="--c:%s"><img src="/img/ui/yuz-%s.webp" alt="" width="144" height="144" loading="lazy"></button>' % (i, esc(self.names[w]), colour, w) for i, (w, _, _, colour, _) in enumerate(CAST))

    def steps(self):
        return "".join('<li><button type="button" data-step="%d"><i>%d</i><h3>%s</h3><p>%s</p><u></u></button></li>' % (i + 1, i + 1, self.t["k%d" % (6 + 2 * i)], self.t["k%d" % (7 + 2 * i)]) for i in range(STEPS))

    def cards(self, played):
        wide = 1.7 if self.group in ("japan", "korea", "china", "taiwan") else 1
        def size(name, effect):                             # a long name, a long word or a long effect is set smaller
            n = min(1, 9.5 / (max(map(len, name.split())) * wide), 19 / (len(name) * wide)); e = min(1, 36 / (len(effect) * wide))
            return ("" if n == 1 else ";--n:%.2f" % max(.6, n)) + ("" if e == 1 else ";--e:%.2f" % max(.78, e))
        out = []
        for kind, colour, name, effect in CARDS[self.code]:
            if (kind in PLAYED) == played:
                inside = '<img src="/img/kart/%s.webp" alt="" width="340" height="335" loading="lazy" decoding="async"><span><b>%s</b>%s</span>' % (kind, name, effect)
                style = 'style="background-image:url(/img/ui/kart-%s.webp)%s"' % (colour, size(name, effect))
                out.append('<li><button class="card" type="button" aria-pressed="false" data-card="%s" %s>%s</button></li>' % (kind, style, inside) if played else '<li><div class="card" %s>%s</div></li>' % (style, inside))
        return "".join(out)

    def films(self):
        return "".join('<button class="key black" type="button" data-film="/video/cash-father-%s.mp4?v=3" data-cover="/img/film-%s.webp">%s <small dir="ltr">%d:%02d</small></button>' % (name, cover, self.t[title], s // 60, s % 60) for name, cover, title, s, _ in FILMS)

    def questions(self):
        return [(self.t["k%d" % (24 + 2 * i)], self.t["k%d" % (25 + 2 * i)]) for i in range(4)]

    def faq(self):
        return "\n      ".join('<details name="faq"%s><summary>%s</summary><p>%s</p></details>' % (" open" if i == 0 else "", q, a) for i, (q, a) in enumerate(self.questions()))

    # ---------- the head ----------
    def title(self):
        return self.t["t1"] if self.page == "home" else "%s · CASH FATHER" % self.t[TITLES[self.page][0]]

    def description(self):
        return self.t["d1" if self.page == "home" else TITLES[self.page][1]]

    def alternates(self):
        out = []
        for l in HAVE:
            for h in l[3]:
                out.append('<link rel="alternate" hreflang="%s" href="%s/%s%s">' % (h, SITE, l[1] + "/" if l[1] else "", self.path))
        return "\n".join(out)

    def fonts(self):
        asked, head, weight, body, line = FONTS[self.group]
        link = "https://fonts.googleapis.com/css2?" + "&amp;".join("family=" + f for f in asked) + "&amp;display=swap"
        out = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="%s" rel="stylesheet">' % link
        if self.page == "play" and self.group in ("japan", "korea", "china", "taiwan"):
            head = '"Besley", ' + head   # the sums keep the game's own numbers
        if self.group != "latin":
            style = ":root:root{--head:%s;--hw:%d;--body:%s;--hl:%s}" % (head, weight, body, line)
        else:
            style = ""
        def longest(key):
            return max(len(re.sub(r"[\u0300-\u036f\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]", "", part)) for part in self.t[key].split("<br>")) * WIDE[self.group]
        if self.page == "play" and longest("o20") > WINNER:
            style += "#son{--fit:%.2f}" % max(.4, WINNER / longest("o20"))
        return out, ("\n<style>%s</style>" % style if style else "")

    def data(self):
        t = self.t
        me = SITE + self.home
        languages = [l[2] for l in HAVE]
        graph = [
            {"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": "CASH FATHER", "inLanguage": languages},
            {"@type": "VideoGame", "@id": SITE + "/#game", "name": "CASH FATHER", "url": me, "sameAs": [DISCORD], "image": SITE + "/img/paylasim.jpg?v=3",
             "description": re.sub(r"<[^>]+>", "", t["p15"]), "genre": [t["x1"], t["x2"], t["x3"]], "gamePlatform": "PC", "operatingSystem": "Windows", "applicationCategory": "Game",
             "playMode": ["MultiPlayer", "SinglePlayer"], "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 8}, "inLanguage": languages,
             "author": {"@type": "Organization", "name": "GAGARA GOGO Interactive"},
             "screenshot": [SITE + self.pic + n + ".webp" for n in ("masa", "sehir", "kartlar", "takas", "karnaval", "gece")], "trailer": {"@id": me + "#trailer"}},
        ] + [
            {"@type": "VideoObject", "@id": me + ("#trailer" if name == "trailer" else "#gameplay"), "name": "CASH FATHER - " + t[title], "description": t[text], "thumbnailUrl": SITE + "/img/film-%s.webp" % cover,
             "contentUrl": SITE + "/video/cash-father-%s.mp4" % name, "uploadDate": FILMED + "T02:30:00+03:00", "duration": "PT%dM%dS" % (s // 60, s % 60)} for name, cover, title, s, text in FILMS if text
        ]
        if self.page != "home":
            graph = [{"@type": "WebPage", "@id": self.url, "url": self.url, "name": self.title(), "description": self.description(), "inLanguage": self.lang,
                      "isPartOf": {"@id": SITE + "/#site"}, "about": {"@type": "VideoGame", "@id": SITE + "/#game", "name": "CASH FATHER", "url": me}},
                     {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "CASH FATHER", "item": me},
                                                                    {"@type": "ListItem", "position": 2, "name": t[TITLES[self.page][0]], "item": self.url}]}]
        else:
            graph.append({"@type": "FAQPage", "@id": me + "#faq", "inLanguage": self.lang, "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in self.questions()]})
            graph.insert(1, {"@type": "WebPage", "@id": self.url, "url": self.url, "name": self.title(), "description": self.description(), "inLanguage": self.lang, "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#game"}})
        return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")

    def head(self, extra=""):
        fonts, style = self.fonts()
        image = SITE + ("/basin/cash-father-key-art.jpg?v=3" if self.page == "press" else "/img/paylasim.jpg?v=3")
        out = ['<!DOCTYPE html>', '<html lang="%s" dir="%s">' % (self.lang, self.dir), '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">']
        if self.page == "home" and not self.folder:
            out.append("<script>%s</script>" % forward("", True))
        out += ['<title>%s</title>' % esc(self.title()), '<meta name="description" content="%s">' % esc(self.description()), '<link rel="canonical" href="%s">' % self.url, self.alternates(),
                '<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">',
                '<meta property="og:type" content="website">', '<meta property="og:site_name" content="CASH FATHER">', '<meta property="og:locale" content="%s">' % self.locale]
        out += ['<meta property="og:locale:alternate" content="%s">' % l[4] for l in HAVE if l[0] != self.code]
        out += ['<meta property="og:title" content="%s">' % esc(self.title()), '<meta property="og:description" content="%s">' % esc(self.description()),
                '<meta property="og:image" content="%s">' % image, '<meta property="og:url" content="%s">' % self.url]
        if self.page == "home":
            out += ['<meta property="og:video" content="%s/video/cash-father-trailer.mp4">' % SITE, '<meta property="og:video:type" content="video/mp4">',
                    '<meta property="og:video:width" content="1920">', '<meta property="og:video:height" content="1080">']
        if self.page == "home":                             # the first picture of the table, by day or by night, is asked for at once
            out.append("<script>(function(){var n,l=document.createElement('link');try{n=localStorage.night==='1'}catch(e){}l.rel='preload';l.as='image';l.fetchPriority='high';l.href='/img/masa/'+(n?'g-':'')+'hub.webp';document.head.append(l)})()</script>")
        out += ['<meta name="twitter:card" content="summary_large_image">', '<meta name="theme-color" content="%s">' % DAY,
                "<script>try{if(localStorage.night==='1'){document.documentElement.classList.add('night');document.querySelector('[name=theme-color]').content='%s'}}catch(e){}</script>" % NIGHT,
                '<link rel="icon" href="/img/favicon.png?v=2">', '<link rel="apple-touch-icon" href="/img/apple-touch-icon.png?v=2">', fonts]
        out.append(extra if extra else '<link rel="stylesheet" href="/styles.css?v=%s">' % VERSION)
        if self.page == "home":
            out.append('<noscript><link rel="stylesheet" href="/noscript.css?v=%s"></noscript>' % VERSION)
        return "\n".join(out) + style + '\n<script type="application/ld+json">%s</script>\n</head>\n' % self.data()

    # ---------- the bar and the foot ----------
    def languages(self):
        links = "".join('<a href="/%s%s" lang="%s" hreflang="%s" data-lang="%s"%s>%s</a>' % (l[1] + "/" if l[1] else "", self.path, l[2], l[2], l[0], ' aria-current="true"' if l[0] == self.code else "", l[5]) for l in HAVE)
        return '<details class="langs"><summary class="round" aria-label="%s: %s">%s<span>%s</span></summary><div class="langs-list">%s</div></details>' % (esc(self.t["a12"]), esc(self.own), ICONS["globe"], self.short, links)

    def bar(self):
        t, h = self.t, self.home
        top = "" if self.page == "home" else h
        nav = "".join('<a href="%s#%s"%s%s><img src="/img/ui/i-%s.webp" alt="" width="200" height="200">%s</a>' % (top, i, ' data-go="%s"' % i if not top else "", ' aria-current="true"' if self.page == "updates" and i == "news" else "", icon, self.place(key)) for i, key, icon, _, _, _ in PLACES)
        return ('<header class="bar">\n  <a class="brand" href="%s"%s><img src="/img/logo.webp?v=2" alt="CASH FATHER" width="560" height="586"></a>\n  <nav aria-label="%s">%s</nav>\n  %s\n'
                '  <button class="round" id="light" type="button" aria-label="%s"><img class="moon" src="/img/ui/i-ay.webp" alt="" width="200" height="200"><img class="sun" src="/img/ui/i-gunes.webp" alt="" width="200" height="200"></button>\n  <a class="key red" href="%s#watch"%s>%s</a>\n</header>\n'
                % (h, " data-home" if not top else "", esc(t["a11"]), nav, self.languages(), esc(t["h29"]), top, ' data-watch="0"' if not top else "", t["p8"]))

    def foot(self):
        t, h = self.t, self.home
        links = "".join('<a href="%s%s/">%s</a>' % (h, p, t[k]) for p, k in (("updates", "t3"), ("press", "t2"), ("privacy", "t4")) if p != self.page)
        return '<footer class="foot"><span dir="ltr">© 2026 GAGARA GOGO Interactive</span>%s<a href="%s" target="_blank" rel="noopener" lang="en">Discord</a></footer>' % (links, DISCORD)

    def build(self):
        template = read(os.path.join(K, "sablon", self.page + ".html"))
        if self.page == "play":                             # a page of its own: its styles and its script stand in the template
            style, rest = template.split("<!--/style-->")
            page = self.head(self.fill(style).strip()) + self.fill(rest)
        else:
            home = self.page == "home"
            main, _, after = template.partition("</main>")
            page = (self.head() + '<body class="%s">\n\n' % ("table" if home else "sheet") + self.bar() + "\n" + self.fill(main) + "</main>\n" + ("" if home else "\n" + self.foot() + "\n") + self.fill(after).strip()
                    + "".join('\n<script src="/%s.js?v=%s"></script>' % (js, VERSION) for js in (("main", "table") if home else ("main",))) + "\n</body>\n</html>\n")
        write(self.home[1:] + self.path + "index.html", page)


def esc(s):
    return html.escape(re.sub(r"<br>", " ", s), quote=True)


def forward(path, root=False):
    """The script that sends a visitor to the page in their language: the one they chose in the menu, else the first of their browser's we have."""
    known = {l[0]: l[1] for l in HAVE}
    browser = {}
    for l in HAVE:
        for h in l[3] + [l[2]]:
            if h != "x-default": browser[h.lower()] = l[1]
    for k, v in (("nn", "no"), ("zh-tw", "zh-hant"), ("zh-hk", "zh-hant"), ("zh-mo", "zh-hant"), ("es-es", "es"), ("es-", "es-419"), ("pt-pt", "pt")):
        if any(l[1] == v for l in HAVE): browser[k] = v
    return ("(function(){var K=%s,B=%s,d=null,s=null;try{s=localStorage.getItem('lang')}catch(e){}if(s!==null&&K[s]!==undefined)d=K[s];"
            "var a=navigator.languages||[navigator.language||''];for(var i=0;d===null&&i<a.length;i++){var l=a[i].toLowerCase(),b=l.split('-'),t=[l,b[0]+'-'+(b[1]||''),b[1]?b[0]+'-':'-',b[0]];"
            "for(var j=0;j<4;j++)if(B[t[j]]!==undefined){d=B[t[j]];break}}%s})()"
            % (json.dumps(known, separators=(",", ":")), json.dumps(browser, separators=(",", ":")),
               "if(d)location.replace('/'+d+'/'+location.search+location.hash)" if root else "location.replace('/'+(d?d+'/':'')+'%s'+location.search+location.hash)" % path))


def old(path, new):
    """An address of the site before it had 30 languages: sends the visitor on, to the page in their language."""
    write(path, '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>CASH FATHER</title>\n<link rel="canonical" href="%s/%s">\n<script>%s</script>\n<noscript><meta http-equiv="refresh" content="0; url=/%s"></noscript>\n</head>\n'
                '<body><p><a href="/%s">CASH FATHER</a></p></body>\n</html>\n' % (SITE, new, forward(new), new, new))


def sitemap():
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">']
    for l in HAVE:
        for page, path in PAGES:
            p = Page(l, page, path); t = p.t
            out.append("<url><loc>%s</loc><lastmod>%s</lastmod>" % (p.url, CHANGED))
            if page == "home":
                out += ["<image:image><image:loc>%s</image:loc></image:image>" % (SITE + i) for i in ["/img/paylasim.jpg"] + [p.pic + n + ".webp" for n in ("masa", "gece", "karnaval", "sehir", "kartlar", "final")]]
                for name, cover, title, seconds, text in FILMS:
                    if text:
                        out.append("<video:video><video:thumbnail_loc>%s/img/film-%s.webp</video:thumbnail_loc><video:title>CASH FATHER - %s</video:title><video:description>%s</video:description>"
                                   "<video:content_loc>%s/video/cash-father-%s.mp4</video:content_loc><video:duration>%d</video:duration><video:publication_date>%s</video:publication_date></video:video>"
                                   % (SITE, cover, html.escape(t[title]), html.escape(t[text]), SITE, name, seconds, FILMED))
            if page == "press":
                out.append("<image:image><image:loc>%s/basin/cash-father-key-art.jpg</image:loc></image:image>" % SITE)
            out.append("</url>")
    write("sitemap.xml", "\n".join(out + ["</urlset>"]) + "\n")


if __name__ == "__main__":
    bad = [b for l in HAVE for b in check(l[0])]
    print("\n".join(bad) if bad else "texts are whole in %d languages" % len(HAVE))
    if "--check" not in sys.argv and not bad:
        for l in HAVE:
            for page, path in PAGES:
                Page(l, page, path).build()
        old("basin.html", "press/"); old("guncellemeler.html", "updates/"); old("gizlilik.html", "privacy/"); old("deneme/index.html", "play/")
        sitemap()
        print("%d pages" % (len(HAVE) * len(PAGES)))
