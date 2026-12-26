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
VERSION = "25"        # of styles.css and main.js: raise it when either changes
CHANGED = "2026-12-26"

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
# how wide a heading's letter is beside Besley's capitals, and how many of Besley's letters fit on a line of the first screen
WIDE = {"latin": 1, "viet": .86, "slav": 1.04, "arab": .62, "thai": .8, "japan": 1.28, "korea": 1.2, "china": 1.28, "taiwan": 1.28}
LINE = 15.5
WINNER = 8   # the same for the words beside the winner in the little game

PAGES = [("home", ""), ("play", "play/"), ("updates", "updates/"), ("press", "press/"), ("privacy", "privacy/")]
TITLES = {"press": ("t2", "d2"), "updates": ("t3", "d3"), "privacy": ("t4", "d4"), "play": ("t5", "d5")}
WHO = ["ece", "baron", "ada", "deniz", "leyla", "aras", "kaan", "necdet"]   # s1 to s8 are their lines
STAND = ["ada", "kaan", "leyla", "necdet", "baron", "ece", "aras", "deniz"]   # how they stand side by side, and their pictures' widths at 760 high
FIGURE = {"ece": 295, "baron": 414, "ada": 295, "deniz": 293, "leyla": 329, "aras": 336, "kaan": 356, "necdet": 411}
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
        if key == "g17":
            return value.replace("{0}", MAIL)
        return re.sub(r"\{(\w+)\}", lambda m: self.names.get(m[1], m[0]), value)

    def fill(self, template):
        special = {"manchester": self.t["o6"].replace("{0}", self.names["manchester"]), "home": self.home, "pic": self.pic, "kit": "%.1f" % (os.path.getsize(os.path.join(W, "basin", "cash-father-press-kit.zip")) / 1e6), "scenes": "" if self.code == "tr" else "en/",
                   "mrent": "200 000" if self.code == "tr" else "100 000",   # what each language's picture of the little game's table says at Manchester
                   "pick": self.pick() if self.page == "home" else ""}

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

    def pick(self):
        return "".join('<button type="button" data-who="%s" data-name="%s" data-line="%s" aria-label="%s" aria-pressed="%s"><img src="/img/kisi/%s.webp" alt="" width="%d" height="760" loading="lazy" decoding="async"></button>'
                       % (w, esc(self.names[w]), esc(self.t["s%d" % (WHO.index(w) + 1)]), esc(self.names[w]), "true" if w == "baron" else "false", w, FIGURE[w]) for w in STAND)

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
        if self.page == "home" and longest("h1") > LINE:
            style += ".hero h1{--fit:%.2f}" % max(.5, LINE / longest("h1"))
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
             "screenshot": [SITE + self.pic + n + ".webp" for n in ("masa", "gece", "karnaval", "kartlar")], "trailer": {"@id": me + "#trailer"}},
            {"@type": "VideoObject", "@id": me + "#trailer", "name": "CASH FATHER - " + t["h13"], "description": t["x4"], "thumbnailUrl": SITE + "/img/fragman-kapak.webp",
             "contentUrl": SITE + "/video/cash-father-trailer.mp4", "uploadDate": "2026-12-11T21:00:00+03:00", "duration": "PT57S"},
            {"@type": "VideoObject", "@id": me + "#gameplay", "name": "CASH FATHER - " + t["h15"], "description": t["x5"], "thumbnailUrl": SITE + "/img/oynanis-kapak.webp",
             "contentUrl": SITE + "/video/cash-father-gameplay.mp4", "uploadDate": "2026-12-11T21:00:00+03:00", "duration": "PT4M13S"},
        ]
        if self.page != "home":
            graph = [{"@type": "WebPage", "@id": self.url, "url": self.url, "name": self.title(), "description": self.description(), "inLanguage": self.lang,
                      "isPartOf": {"@id": SITE + "/#site"}, "about": {"@type": "VideoGame", "@id": SITE + "/#game", "name": "CASH FATHER", "url": me}},
                     {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "CASH FATHER", "item": me},
                                                                    {"@type": "ListItem", "position": 2, "name": t[TITLES[self.page][0]], "item": self.url}]}]
        else:
            graph.insert(1, {"@type": "WebPage", "@id": self.url, "url": self.url, "name": self.title(), "description": self.description(), "inLanguage": self.lang, "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#game"}})
        return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")

    def head(self, extra=""):
        fonts, style = self.fonts()
        image = SITE + ("/basin/cash-father-key-art.jpg?v=3" if self.page == "press" else "/img/paylasim.jpg?v=3")
        out = ['<!DOCTYPE html>', '<html lang="%s" dir="%s">' % (self.lang, self.dir), '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">']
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
        out += ['<meta name="twitter:card" content="summary_large_image">', '<meta name="theme-color" content="#100d0c">',
                '<link rel="icon" href="/img/favicon.png?v=2">', '<link rel="apple-touch-icon" href="/img/apple-touch-icon.png?v=2">', fonts]
        out.append(extra if extra else '<link rel="stylesheet" href="/styles.css?v=%s">' % VERSION)
        return "\n".join(out) + style + '\n<script type="application/ld+json">%s</script>\n</head>\n' % self.data()

    # ---------- the bar and the foot ----------
    def languages(self):
        links = "".join('<a href="/%s%s" lang="%s" hreflang="%s" data-lang="%s"%s>%s</a>' % (l[1] + "/" if l[1] else "", self.path, l[2], l[2], l[0], ' aria-current="true"' if l[0] == self.code else "", l[5]) for l in HAVE)
        globe = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 0c3 2.6 3 15.4 0 18-3-2.6-3-15.4 0-18zM3.5 9h17M3.5 15h17"/></svg>'
        return '<details class="langs"><summary aria-label="%s: %s">%s<span>%s</span></summary><div class="langs-list">%s</div></details>' % (esc(self.t["a12"]), esc(self.own), globe, self.short, links)

    def bar(self):
        t, h = self.t, self.home
        if self.page == "home":
            logo, links = "#top", [("#dene", "a1"), ("#video", "a2"), ("#oyun", "a3"), ("#gece", "a4"), ("#resimler", "a5"), ("#topluluk", "a6"), (h + "updates/", "a7"), ("#destek", "a8")]
        else:
            logo, links = h, [(h, "a9"), (h + "press/", "a10"), (h + "updates/", "a7")]
        nav = "\n".join('    <a href="%s"%s>%s</a>' % (a, ' class="on"' if a == h + self.path and self.page != "home" else "", t[k]) for a, k in links)
        discord = "" if self.page == "home" else '\n  <a class="btn btn-discord btn-red btn-small" href="%s" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="%s"/></svg><span lang="en">Discord</span></a>' % (DISCORD, read(os.path.join(K, "sablon", "discord.txt")).strip())
        return ('<header class="bar">\n  <a class="bar-logo" href="%s" dir="ltr"><img src="/img/favicon.png?v=2" alt="" width="38" height="38"><span>CASH FATHER</span></a>\n  <nav class="bar-links">\n%s\n  </nav>%s\n'
                '  <button class="menu-key" type="button" aria-label="%s" aria-expanded="false"><span></span></button>\n  %s\n</header>\n') % (logo, nav, discord, esc(t["a11"]), self.languages())

    def foot(self):
        t, h = self.t, self.home
        links = ['<a href="%s" target="_blank" rel="noopener">Discord</a>' % DISCORD] + ['<a href="%s%s/">%s</a>' % (h, p, t[k]) for p, k in (("updates", "a7"), ("press", "t2"), ("privacy", "t4")) if p != self.page]
        return '<footer class="foot">\n  <p dir="ltr">© 2026 CASH FATHER · GAGARA GOGO Interactive</p>\n  <p>%s</p>\n</footer>' % " · ".join(links)

    def build(self):
        template = read(os.path.join(K, "sablon", self.page + ".html"))
        if self.page == "play":                             # a page of its own: its styles and its script stand in the template
            style, rest = template.split("<!--/style-->")
            page = self.head(self.fill(style).strip()) + self.fill(rest)
        else:
            main, _, after = template.partition("</main>")
            page = self.head() + "<body>\n\n" + self.bar() + "\n" + self.fill(main) + "</main>\n\n" + self.foot() + "\n" + self.fill(after).strip() + '\n<script src="/main.js?v=%s"></script>\n</body>\n</html>\n' % VERSION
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
                for name, text, key, cover, seconds in (("trailer", "x4", "h13", "fragman", 57), ("gameplay", "x5", "h15", "oynanis", 253)):
                    out.append("<video:video><video:thumbnail_loc>%s/img/%s-kapak.webp</video:thumbnail_loc><video:title>CASH FATHER - %s</video:title><video:description>%s</video:description>"
                               "<video:content_loc>%s/video/cash-father-%s.mp4</video:content_loc><video:duration>%d</video:duration><video:publication_date>2026-12-11</video:publication_date></video:video>"
                               % (SITE, cover, html.escape(t[key]), html.escape(t[text]), SITE, name, seconds))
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
