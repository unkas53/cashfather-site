// What every page of the site has: the menu of languages, day and night, the notes' silent films, and pictures that open large.
(function () {
  var html = document.documentElement;
  var media = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var thrifty = media("(prefers-reduced-motion: reduce)") || (navigator.connection && navigator.connection.saveData);
  var $ = function (q, root) { return (root || document).querySelector(q); };
  var $$ = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };

  // ---------- Every language has pages of its own; the menu's choice is kept, so that cashfather.games opens in it. ----------
  var langs = $(".langs");
  langs.addEventListener("click", function (e) {
    var a = e.target.closest("[data-lang]");
    if (!a) return;
    try { localStorage.setItem("lang", a.getAttribute("data-lang")); } catch (err) {}
    if (location.hash) a.hash = location.hash;
  });
  document.addEventListener("click", function (e) { if (langs.open && !langs.contains(e.target)) langs.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && langs.open) { langs.open = false; e.stopImmediatePropagation(); } });

  // ---------- Day and night: the head's script sets the kept choice before the page is drawn, the round key changes it. ----------
  var edge = $('meta[name="theme-color"]');
  $("#light").addEventListener("click", function () {
    var night = html.classList.toggle("night");
    edge.content = getComputedStyle(html).getPropertyValue("--sky").trim();
    try { localStorage.setItem("night", night ? "1" : "0"); } catch (err) {}
    document.dispatchEvent(new CustomEvent("light"));
  });

  // ---------- A ribbon's words stand on one line if they can, else on two smaller ones. ----------
  function ribbons() {
    $$(".ribbon h1, .ribbon h2").forEach(function (h) {
      h.style.fontSize = "";
      var full = parseFloat(getComputedStyle(h).fontSize), part = 1;
      function lines(most) { return Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)) <= most && h.scrollWidth <= h.clientWidth + 1; }
      while (part > .74 && !lines(1)) h.style.fontSize = full * (part -= .03) + "px";
      if (!lines(1)) for (part = .86; part > .6; part -= .04) { h.style.fontSize = full * part + "px"; if (lines(2)) break; }
    });
  }
  // ---------- The menu stays on its strip and the bar inside the screen in every language: letters that would not fit are set smaller. ----------
  var menu = $(".bar nav"), brand = $(".brand"), red = $(".bar > .key"), phone = window.matchMedia("(max-aspect-ratio: 5/4), (max-width: 1000px) and (min-height: 521px)");
  function bar() {
    function box(e) { return e.getBoundingClientRect(); }
    function shrink(e, out) { var o = 1; e.style.setProperty("--o", 1); while (o > .6 && out()) e.style.setProperty("--o", o -= .03); }
    var W = html.clientWidth, links = $$("a", menu);
    shrink(red, function () { return phone.matches && (Math.max(box(red).right, box(brand).right) > W - 8 || Math.min(box(red).left, box(brand).left) < 8); });
    shrink(menu, function () {
      if (phone.matches) return false;
      var a = box(links[0]), z = box(links[links.length - 1]), strip = box(menu);
      return Math.min(a.left, z.left) < strip.left + 6 || Math.max(a.right, z.right) > strip.right - 6;
    });
    links.forEach(function (a) {
      a.style.fontSize = "";
      if (phone.matches) for (var s = parseFloat(getComputedStyle(a).fontSize); s > 8 && a.scrollWidth > a.clientWidth; s -= .4) a.style.fontSize = s + "px";
    });
  }
  function fit() { bar(); ribbons(); }
  fit();
  window.addEventListener("resize", fit);
  document.addEventListener("ribbons", ribbons);
  if (document.fonts) document.fonts.ready.then(fit);

  // ---------- The notes' silent films: each loads as it nears the screen and runs only while it is on it. ----------
  var silent = $$("video[data-film]");
  if (silent.length && !thrifty && "IntersectionObserver" in window) {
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
    silent.forEach(function (v) { films.observe(v); });
  }

  // ---------- Pictures open large over the page, with keys to go through them. ----------
  var over = $(".light");
  if (!over) return;
  var way = html.dir === "rtl" ? -1 : 1, large = $("img", over), shots = $$("a[data-big]"), here = 0, opener = null;
  function open(i) {
    here = (i + shots.length) % shots.length;
    large.src = shots[here].getAttribute("href"); large.alt = $("img", shots[here]).alt;
    if (over.hidden) { over.hidden = false; $(".close", over).focus(); }
  }
  function close() { over.hidden = true; large.removeAttribute("src"); if (opener) opener.focus({ preventScroll: true }); }
  shots.forEach(function (a, i) { a.addEventListener("click", function (e) { e.preventDefault(); opener = a; open(i); }); });
  over.addEventListener("click", function (e) {
    if (e.target.closest(".prev")) open(here - 1);
    else if (e.target.closest(".next")) open(here + 1);
    else if (e.target !== large) close();
  });
  document.addEventListener("keydown", function (e) {
    if (over.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") open(here - way);
    if (e.key === "ArrowRight") open(here + way);
  });
})();
