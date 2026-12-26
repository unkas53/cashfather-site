(function () {
  var html = document.documentElement;
  html.classList.add("js");
  var media = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var still = media("(prefers-reduced-motion: reduce)");
  var thrifty = still || (navigator.connection && navigator.connection.saveData);
  var $$ = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };
  var watches = "IntersectionObserver" in window;

  // ---------- Every language has pages of its own; the menu's choice is kept, so that cashfather.games opens in it. ----------
  var langs = document.querySelector(".langs");
  if (langs) {
    langs.addEventListener("click", function (e) {
      var a = e.target.closest("[data-lang]");
      if (!a) return;
      try { localStorage.setItem("lang", a.getAttribute("data-lang")); } catch (err) {}
      if (location.hash) a.hash = location.hash;
    });
    document.addEventListener("click", function (e) { if (langs.open && !langs.contains(e.target)) langs.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") langs.open = false; });
  }

  // ---------- The game's silent films behind the page: each loads as it nears the screen and runs only while it is on it. ----------
  if (!thrifty && watches) {
    var films = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        v.wanted = e.isIntersecting;
        if (!e.isIntersecting) { v.pause(); return; }
        if (!v.src) {
          v.src = v.getAttribute("data-film").replace(".mp4", window.innerWidth * (window.devicePixelRatio || 1) > 1500 ? ".mp4" : "-k.mp4");
          v.addEventListener("playing", function () { v.classList.add("live"); });
        }
        run(v);
      });
    }, { rootMargin: "10% 0px" });
    $$("video[data-film]").forEach(function (v) { films.observe(v); });
  }
  // A film of the day's scenes runs only while its own scene is the one shown.
  function run(v) {
    var scene = v.parentElement, off = scene.parentElement.classList.contains("stage") && !scene.classList.contains("on");
    if (!v.src) return;
    if (off || !v.wanted) { v.pause(); return; }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  // ---------- The day at the table: the scene behind is the one of the window nearest the middle of the screen. ----------
  var day = document.querySelector(".day");
  var steps = $$(".step"), scenes = $$(".stage .scene"), shown = -1;
  function stage() {
    if (!day) return;
    var box = day.getBoundingClientRect(), tall = window.innerHeight;
    if (box.top > tall || box.bottom < 0) return;
    day.classList.toggle("moved", box.top < -tall * 0.15);
    var at = 0;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < tall * 0.55) at = i; });
    if (at === shown) return;
    shown = at;
    scenes.forEach(function (s, i) {
      s.classList.toggle("on", i === at);
      $$("img[data-src]", s).forEach(function (img) { if (Math.abs(i - at) < 2) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); } });
      if (i === at + 1) $$("img[data-src]", s).forEach(function (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); });
      $$("video", s).forEach(run);
    });
  }

  // ---------- The bar marks the section on screen. ----------
  var links = $$('.bar-links a[href^="#"]').map(function (a) { return [a, document.querySelector(a.getAttribute("href"))]; });
  var waiting = false;
  function moved() {
    waiting = false;
    stage();
    var mid = window.innerHeight * 0.45;
    var here = links.filter(function (l) {
      if (!l[1]) return false;
      var r = l[1].getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    // Two sections can stand side by side: then the one just asked for, or the first.
    var one = here.filter(function (l) { return l[0].getAttribute("href") === location.hash; })[0] || here[0];
    links.forEach(function (l) { l[0].classList.toggle("on", l === one); });
  }
  function soon() { if (!waiting) { waiting = true; requestAnimationFrame(moved); } }
  window.addEventListener("scroll", soon, { passive: true });
  window.addEventListener("resize", soon);
  moved();

  // ---------- The eight at the table: the chosen one steps forward and says their line. ----------
  var says = document.querySelector(".says"), line = document.querySelector(".line");
  if (says && line) {
    var people = $$("[data-who]", line);
    var choose = function (b, quiet) {
      people.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      says.firstElementChild.textContent = b.getAttribute("data-name");
      says.lastElementChild.textContent = b.getAttribute("data-line");
      if (!quiet && !still && says.animate) says.animate([{ transform: "translateY(12px) scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
      if (!quiet && line.scrollWidth > line.clientWidth) line.scrollTo({ left: line.scrollLeft + b.getBoundingClientRect().left + b.offsetWidth / 2 - innerWidth / 2, behavior: still ? "auto" : "smooth" });
    };
    people.forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
    choose(people.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || people[0], true);
    // On a phone only a few of them fit: the one who speaks stands in the middle from the start.
    var first = people.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0];
    if (line.scrollWidth > line.clientWidth) line.scrollLeft += first.getBoundingClientRect().left + first.offsetWidth / 2 - innerWidth / 2;
    // On a phone the row is pushed with the finger: whoever stands in the middle speaks.
    var settle;
    line.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        var mid = innerWidth / 2, best = null, far = 1e9;
        people.forEach(function (b) { var r = b.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < far) { far = d; best = b; } });
        if (best && best.getAttribute("aria-pressed") !== "true") choose(best, true);
      }, 120);
    }, { passive: true });
  }

  // ---------- Day and night: the line follows the slider; it sweeps once when first seen. ----------
  $$(".compare").forEach(function (box) {
    var input = box.querySelector("input");
    function set(v) { box.style.setProperty("--split", v + "%"); }
    input.addEventListener("input", function () { set(input.value); box.dataset.touched = "1"; });
    set(input.value);
    if (still || !watches) return;
    var once = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      once.disconnect();
      var start = null;
      function sweep(t) {
        if (box.dataset.touched) return;
        if (start === null) start = t;
        var k = Math.min(1, (t - start) / 3600), v = 50 + 34 * Math.sin(k * Math.PI * 2) * (1 - k);
        set(v); input.value = v;
        if (k < 1) requestAnimationFrame(sweep);
      }
      setTimeout(function () { requestAnimationFrame(sweep); }, 500);
    }, { threshold: 0.5 });
    once.observe(box);
  });

  // ---------- The videos: the gold key starts one; only one plays at a time. ----------
  var videos = $$(".video-box video");
  videos.forEach(function (video) {
    var box = video.parentElement, key = box.querySelector(".play");
    if (key) key.addEventListener("click", function () { video.controls = true; video.play(); });
    video.addEventListener("play", function () {
      box.classList.add("playing");
      videos.forEach(function (other) { if (other !== video) other.pause(); });
    });
    video.addEventListener("pause", function () { if (video.currentTime === 0) box.classList.remove("playing"); });
    video.addEventListener("ended", function () { box.classList.remove("playing"); });
  });
  // The trailer plays by itself, without sound, while it is on screen; "Watch with sound" starts it from the beginning.
  var preview = document.querySelector("video[data-preview]");
  if (preview && !thrifty && watches) {
    var pbox = preview.parentElement, unmute = pbox.querySelector(".unmute"), owned = false;
    preview.loop = true;
    pbox.classList.add("previewing");
    var own = function () {
      if (owned) return;
      owned = true; pbox.classList.remove("previewing"); if (unmute) unmute.hidden = true;
      preview.loop = false; preview.muted = false; preview.controls = true; preview.currentTime = 0; preview.play();
    };
    if (unmute) unmute.addEventListener("click", own);
    preview.addEventListener("click", function () { if (!owned) own(); });
    var pkey = pbox.querySelector(".play");
    if (pkey) pkey.addEventListener("click", own);
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (owned) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          var p = preview.play();
          if (p && p.then) p.then(function () { if (unmute) unmute.hidden = false; }, function () {});
        } else preview.pause();
      });
    }, { threshold: 0.5 }).observe(preview);
  }

  // ---------- "Watch the trailer" opens it large, with sound; Esc, the cross or a click outside closes it. ----------
  var tmodal = document.querySelector(".tmodal");
  if (tmodal) {
    var tvideo = tmodal.querySelector("video"), opener = null;
    var closeTrailer = function () { tvideo.pause(); tmodal.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); };
    $$("[data-trailer]").forEach(function (b) {
      b.addEventListener("click", function () {
        opener = b; tmodal.hidden = false; document.body.style.overflow = "hidden";
        videos.forEach(function (v) { v.pause(); });
        tvideo.currentTime = 0; tvideo.muted = false; tvideo.play(); tmodal.querySelector("button").focus();
      });
    });
    tmodal.addEventListener("click", function (e) { if (e.target === tmodal || e.target.closest(".tmodal-close")) closeTrailer(); });
    tvideo.addEventListener("ended", closeTrailer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tmodal.hidden) closeTrailer(); });
  }

  // ---------- On a phone the bar's links open from a menu key. ----------
  var bar = document.querySelector(".bar"), menuKey = document.querySelector(".menu-key");
  if (menuKey && bar) {
    var fold = function (open) { bar.classList.toggle("open", open); menuKey.setAttribute("aria-expanded", open ? "true" : "false"); };
    menuKey.addEventListener("click", function () { fold(!bar.classList.contains("open")); });
    $$(".bar-links a").forEach(function (a) { a.addEventListener("click", function () { fold(false); }); });
    document.addEventListener("click", function (e) { if (!bar.contains(e.target)) fold(false); });
  }

  // ---------- The small preview opens in its place on a computer, and on a page of its own on a phone. ----------
  var demo = document.querySelector("[data-demo]");
  if (demo) {
    demo.addEventListener("click", function (e) {
      if (window.innerWidth < 900) return;
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = demo.getAttribute("href"); f.title = "CASH FATHER"; f.allow = "autoplay; fullscreen";
      demo.parentElement.replaceChildren(f);
    });
  }

  // ---------- The pictures open large over the page, with keys to go through them. ----------
  var viewer = document.querySelector(".viewer");
  if (!viewer) return;
  var big = viewer.querySelector("img"), shots = $$("[data-big]"), at = 0, from = null;
  function show(i) {
    at = (i + shots.length) % shots.length;
    big.src = shots[at].getAttribute("href");
    big.alt = shots[at].querySelector("img").alt;
    viewer.hidden = false;
    [at + 1, at - 1].forEach(function (n) { new Image().src = shots[(n + shots.length) % shots.length].getAttribute("href"); });
  }
  function close() { viewer.hidden = true; big.removeAttribute("src"); if (from) from.focus({ preventScroll: true }); }
  shots.forEach(function (link, i) {
    link.addEventListener("click", function (event) { event.preventDefault(); from = link; show(i); viewer.querySelector(".viewer-close").focus(); });
  });
  viewer.addEventListener("click", function (e) {
    if (e.target.closest(".viewer-prev")) show(at - 1);
    else if (e.target.closest(".viewer-next")) show(at + 1);
    else if (e.target !== big) close();
  });
  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
})();
