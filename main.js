(function () {
  var html = document.documentElement;
  var media = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var still = media("(prefers-reduced-motion: reduce)");
  var thrifty = still || (navigator.connection && navigator.connection.saveData);
  var $ = function (q, root) { return (root || document).querySelector(q); };
  var $$ = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };
  var watches = "IntersectionObserver" in window;
  var smooth = still ? "auto" : "smooth";
  function press(list, one) { list.forEach(function (b) { b.setAttribute("aria-pressed", b === one ? "true" : "false"); }); }

  // ---------- Every language has pages of its own; the menu's choice is kept, so that cashfather.games opens in it. ----------
  var langs = $(".langs");
  langs.addEventListener("click", function (e) {
    var a = e.target.closest("[data-lang]");
    if (!a) return;
    try { localStorage.setItem("lang", a.getAttribute("data-lang")); } catch (err) {}
    if (location.hash) a.hash = location.hash;
  });
  document.addEventListener("click", function (e) { if (langs.open && !langs.contains(e.target)) langs.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") langs.open = false; });

  // ---------- Day and night: the head's script sets the kept choice before the page is drawn, the round key changes it. ----------
  // The night's pictures are fetched only when it is night, or when the key is about to be pressed.
  var light = $("#light"), edge = $('meta[name="theme-color"]');
  function dark() { $$("[data-dark]").forEach(function (img) { img.src = img.getAttribute("data-dark"); img.removeAttribute("data-dark"); }); }
  if (html.classList.contains("night")) dark();
  ["pointerenter", "focus"].forEach(function (n) { light.addEventListener(n, dark); });
  light.addEventListener("click", function () {
    dark();
    var night = html.classList.toggle("night");
    edge.content = getComputedStyle(html).getPropertyValue("--paper").trim();
    try { localStorage.setItem("night", night ? "1" : "0"); } catch (err) {}
  });

  // ---------- The game's silent films: each loads as it nears the screen and runs only while it is on it. ----------
  if (!thrifty && watches) {
    var films = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (!e.isIntersecting) { v.pause(); return; }
        if (!v.src) {
          v.src = v.getAttribute("data-film").replace(".mp4", v.clientWidth * (window.devicePixelRatio || 1) > 1300 ? ".mp4" : "-k.mp4");
          v.addEventListener("playing", function () { v.classList.add("live"); });
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
    }, { rootMargin: "10% 0px" });
    $$("video[data-film]").forEach(function (v) { films.observe(v); });
  }

  // ---------- The bar marks the part of the page on screen. ----------
  var links = $$('.links a[href^="#"]').map(function (a) { return [a, $(a.getAttribute("href"))]; }), waiting = false;
  function moved() {
    waiting = false;
    var mid = window.innerHeight * 0.4;
    links.forEach(function (l) { var r = l[1].getBoundingClientRect(); l[0].classList.toggle("on", r.top <= mid && r.bottom > mid); });
  }
  if (links.length) { window.addEventListener("scroll", function () { if (!waiting) { waiting = true; requestAnimationFrame(moved); } }, { passive: true }); moved(); }

  // ---------- How to play: a number on the table opens its step, and the lens above the text shows that place large. ----------
  var pins = $$(".pin"), again = [];
  if (pins.length) {
    var texts = $$(".step-texts > div"), lens = $(".lens"), count = $(".step-keys b"), at = 0, ZOOM = 4.3;
    var step = function (i) {
      at = (i + pins.length) % pins.length;
      press(pins, pins[at]);
      texts.forEach(function (t, j) { t.classList.toggle("on", j === at); });
      count.textContent = (at + 1) + " / " + pins.length;
      var tall = lens.clientHeight / Math.max(lens.clientWidth, 1) || 0.65, high = ZOOM * 9 / 16, x = pins[at].dataset.x / 100, y = pins[at].dataset.y / 100;
      var place = function (v) { return Math.min(1, Math.max(0, v)) * 100 + "%"; };
      $$("i", lens).forEach(function (l) { l.style.backgroundPosition = place((x * ZOOM - 0.5) / (ZOOM - 1)) + " " + place(((y - 0.02) * high - tall / 2) / (high - tall)); });
    };
    pins.forEach(function (b, i) { b.addEventListener("click", function () { lens.classList.add("moves"); step(i); }); });
    $$(".step-keys button").forEach(function (b, i) { b.addEventListener("click", function () { lens.classList.add("moves"); step(at + (i ? 1 : -1)); }); });
    again.push(function () { step(at); });
  }

  // ---------- The cards slide by with the two keys, or with the finger. ----------
  var cards = $(".cards"), way = html.dir === "rtl" ? -1 : 1;
  $$("[data-cards]").forEach(function (b) { b.addEventListener("click", function () { cards.scrollBy({ left: b.dataset.cards * way * cards.clientWidth * 0.8, behavior: smooth }); }); });

  // ---------- The first screen: the flight over the table in six acts. The line over an act's name fills as it plays, a press goes to it. ----------
  var flight = $(".flight video"), acts = $$(".acts button");
  if (flight && acts.length) {
    var tick = function () {
      var t = flight.currentTime;
      acts.forEach(function (b) {
        var a = +b.dataset.from, z = +b.dataset.to;
        b.classList.toggle("on", t >= a && t < z);
        b.style.setProperty("--p", Math.max(0, Math.min(1, (t - a) / (z - a))));
      });
      if (!flight.paused) requestAnimationFrame(tick);
    };
    flight.addEventListener("playing", tick);
    acts.forEach(function (b) { b.addEventListener("click", function () {
      if (!flight.src) { flight.src = flight.getAttribute("data-film").replace(".mp4", "-k.mp4"); flight.classList.add("live"); }
      flight.currentTime = +b.dataset.from + 0.05; flight.play();
    }); });
  }

  // ---------- The eight characters: the chosen one says their line in a balloon over their head. ----------
  var cast = $(".cast"), says = $(".says");
  if (cast) {
    var people = $$("button", cast);
    var speak = function (b, go) {
      press(people, b);
      says.textContent = b.dataset.line;
      // The row may be wider than the screen (a phone); in a right-to-left page it then runs to the left of zero.
      var over = cast.scrollWidth - cast.clientWidth, side = over > 0 ? 20 : 0, mid = b.offsetLeft + b.offsetWidth / 2, wide = says.offsetWidth;
      var from = way < 0 ? -over : 0, x = Math.max(from + side, Math.min(mid - wide / 2, from + cast.scrollWidth - wide - side));
      says.style.translate = x + "px " + (b.offsetTop - says.offsetHeight - 22) + "px";
      says.style.setProperty("--q", (mid - x) + "px");
      if (go && over > 0) cast.scrollTo({ left: mid - cast.clientWidth / 2, behavior: go === 1 ? "auto" : smooth });
    };
    people.forEach(function (b) { b.addEventListener("click", function () { speak(b, 2); }); });
    again.push(function () { speak($('[aria-pressed="true"]', cast), 1); });
  }

  // What was measured is measured again when the page is laid out anew.
  function measure() { again.forEach(function (f) { f(); }); }
  measure();
  var wide = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== wide) { wide = window.innerWidth; measure(); } });
  window.addEventListener("load", measure);
  if (document.fonts) document.fonts.ready.then(measure);

  // ---------- Films and pictures open large over the page, with keys to go through them. ----------
  var over = $(".light");
  if (!over) return;
  var large = $("img", over), film = $("video", over), shots = $$("[data-film-big], a[data-big]"), here = 0, opener = null;
  function open(i) {
    here = (i + shots.length) % shots.length;
    var s = shots[here], src = s.getAttribute("data-film-big"), pic = $("img", s);
    if (film) { film.pause(); film.hidden = !src; }
    large.hidden = !!src;
    if (src) { film.poster = pic.src; film.src = src; film.play().catch(function () {}); }
    else { if (film) film.removeAttribute("src"); large.src = s.getAttribute("href"); large.alt = pic.alt; }
    if (over.hidden) { over.hidden = false; if (flight) flight.pause(); $(".close", over).focus(); }
  }
  function close() {
    over.hidden = true; large.removeAttribute("src");
    if (film) { film.pause(); film.removeAttribute("src"); film.load(); }
    if (opener) opener.focus({ preventScroll: true });
    if (flight && flight.src && !still && flight.getBoundingClientRect().bottom > 0) flight.play();
  }
  shots.forEach(function (a, i) { a.addEventListener("click", function (e) { e.preventDefault(); opener = a; open(i); }); });
  $$("[data-play]").forEach(function (b) { b.addEventListener("click", function () { opener = b; open(+b.dataset.play); }); });
  over.addEventListener("click", function (e) {
    if (e.target.closest(".prev")) open(here - 1);
    else if (e.target.closest(".next")) open(here + 1);
    else if (e.target !== large && e.target !== film) close();
  });
  document.addEventListener("keydown", function (e) {
    if (over.hidden) return;
    if (e.key === "Escape") close();
    if (e.target === film) return;   // the arrows wind the film
    if (e.key === "ArrowLeft") open(here - way);
    if (e.key === "ArrowRight") open(here + way);
  });
})();
