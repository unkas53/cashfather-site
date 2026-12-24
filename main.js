(function () {
  var html = document.documentElement;
  html.classList.add("js");
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (q, root) { return Array.prototype.slice.call((root || document).querySelectorAll(q)); };

  // ---------- Language: a saved choice, else the browser's (Turkish for Turkish, English for everyone else). ----------
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  var lang = saved || ((navigator.language || "tr").toLowerCase().indexOf("tr") === 0 ? "tr" : "en");

  // The game's pictures: Turkish ones in img/, English ones (the game run in English) in img/en/.
  function local(path, en) {
    path = (path || "").replace(/^img\/en\//, "img/");
    return en ? path.replace(/^img\//, "img/en/") : path;
  }
  function pictures() {
    var en = lang === "en";
    $$("[data-big]").forEach(function (link) { link.setAttribute("href", local(link.getAttribute("href"), en)); });
    $$("img[data-src]").forEach(function (img) { img.src = local(img.getAttribute("data-src"), en); });
  }
  // Once the page is in, the other language's pictures and the large ones load quietly,
  // so that a change of language or a click on a picture shows at once.
  var kept = [];
  window.addEventListener("load", function () {
    var later = [];
    $$("img[data-src]").forEach(function (img) { later.push(local(img.getAttribute("data-src"), lang !== "en")); });
    $$("[data-big]").forEach(function (link) {
      later.push(local(link.getAttribute("href"), false), local(link.getAttribute("href"), true));
    });
    setTimeout(function () {
      later.forEach(function (src) { var i = new Image(); i.decoding = "async"; i.src = src; kept.push(i); });
    }, 400);
  });
  function apply() { html.lang = lang; pictures(); }
  apply();

  var button = document.querySelector(".lang");
  if (button) {
    button.addEventListener("click", function () {
      lang = html.lang === "tr" ? "en" : "tr";
      apply();
      try { localStorage.setItem("lang", lang); } catch (e) {}
    });
  }

  // ---------- The bar turns solid once the page moves, and marks the section on screen. ----------
  var bar = document.querySelector(".bar");
  var links = $$(".bar-links a");
  function onScroll() {
    var y = window.scrollY;
    if (bar) bar.classList.toggle("solid", y > 40);
    var mid = window.innerHeight * 0.4;
    links.forEach(function (a) {
      var href = a.getAttribute("href");
      var target = href.charAt(0) === "#" && document.querySelector(href);
      if (!target) return;
      var r = target.getBoundingClientRect();
      a.classList.toggle("on", r.top <= mid && r.bottom > mid);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Things slide in as they come on screen; the numbers count up. ----------
  function countUp(el) {
    var to = +el.getAttribute("data-count");
    if (still) { el.textContent = to; return; }
    var start = null;
    el.textContent = "0";
    function step(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / 1400);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        $$("[data-count]", e.target).forEach(countUp);
        seen.unobserve(e.target);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px 80px 0px" });
    $$(".reveal").forEach(function (el) { seen.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // ---------- Day and night: the line follows the slider; it sweeps once when first seen. ----------
  $$(".compare").forEach(function (box) {
    var input = box.querySelector("input");
    function set(v) { box.style.setProperty("--split", v + "%"); }
    input.addEventListener("input", function () { set(input.value); box.dataset.touched = "1"; });
    set(input.value);
    if (still || !("IntersectionObserver" in window)) return;
    var once = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      once.disconnect();
      var start = null;
      function sweep(t) {
        if (box.dataset.touched) return;
        if (start === null) start = t;
        var k = Math.min(1, (t - start) / 2600);
        var v = 50 + 38 * Math.sin(k * Math.PI * 2) * (1 - k);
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
    // The controls come with the first play, so the poster is seen whole until then.
    if (key) key.addEventListener("click", function () { video.controls = true; video.play(); });
    video.addEventListener("play", function () {
      box.classList.add("playing");
      videos.forEach(function (other) { if (other !== video) other.pause(); });
    });
    video.addEventListener("pause", function () { if (video.currentTime === 0) box.classList.remove("playing"); });
    video.addEventListener("ended", function () { box.classList.remove("playing"); });
  });

  // ---------- "Watch the trailer" opens it large, with sound; Esc, the cross or a click outside closes it. ----------
  var tmodal = document.querySelector(".tmodal");
  if (tmodal) {
    var tvideo = tmodal.querySelector("video");
    function openTrailer() {
      tmodal.hidden = false; document.body.style.overflow = "hidden";
      $$("video").forEach(function (v) { if (v !== tvideo) v.pause(); });
      tvideo.currentTime = 0; tvideo.muted = false; tvideo.play();
    }
    function closeTrailer() { tvideo.pause(); tmodal.hidden = true; document.body.style.overflow = ""; }
    $$("[data-trailer]").forEach(function (b) { b.addEventListener("click", openTrailer); });
    tmodal.addEventListener("click", function (e) { if (e.target === tmodal || e.target.classList.contains("tmodal-close")) closeTrailer(); });
    tvideo.addEventListener("ended", closeTrailer);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tmodal.hidden) closeTrailer(); });
  }

  // ---------- On a phone the bar's links open from a menu key. ----------
  var menuKey = document.querySelector(".menu-key");
  if (menuKey && bar) {
    menuKey.addEventListener("click", function () {
      var open = bar.classList.toggle("open");
      menuKey.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".bar-links a").forEach(function (a) { a.addEventListener("click", function () { bar.classList.remove("open"); menuKey.setAttribute("aria-expanded", "false"); }); });
  }

  // ---------- The trailer plays by itself, without sound and on a loop, while it is on screen; ----------
  // ---------- "Watch with sound" starts it from the beginning with sound and its controls. ----------
  var preview = document.querySelector("video[data-preview]");
  var thrifty = still || (navigator.connection && navigator.connection.saveData);
  if (preview && !thrifty && "IntersectionObserver" in window) {
    var pbox = preview.parentElement, unmute = pbox.querySelector(".unmute"), owned = false;
    preview.loop = true;
    pbox.classList.add("previewing");
    function own() {
      if (owned) return;
      owned = true; pbox.classList.remove("previewing"); if (unmute) unmute.hidden = true;
      preview.loop = false; preview.muted = false; preview.controls = true; preview.currentTime = 0; preview.play();
    }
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

  // ---------- The hero takes the chosen character's own colour. ----------
  var hero = document.querySelector(".hero"), says = document.querySelector(".hero-says");
  function choose(b, quiet) {
    var who = b.getAttribute("data-who"), man = hero.querySelector(".hero-man");
    hero.className = "hero " + who;
    $$("[data-who]").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
    man.src = "deneme/r/" + who + ".webp";
    says.firstChild.textContent = b.getAttribute("data-name");
    says.lastChild.textContent = b.getAttribute("data-" + html.lang);
    if (!quiet && !still && man.animate) man.animate([{ transform: "translateX(30%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.9,.25,1)" });
  }
  function chosen() { return hero.querySelector('[data-who][aria-pressed="true"]'); }
  if (hero) {
    $$("[data-who]").forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
    choose(chosen(), true);
    if (button) button.addEventListener("click", function () { choose(chosen(), true); });
  }

  // ---------- The small preview opens in its place on a computer, and on a page of its own on a phone. ----------
  var demo = document.querySelector("[data-demo]");
  if (demo) {
    demo.addEventListener("click", function (e) {
      if (window.innerWidth < 900) return;
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = "deneme/"; f.title = "CASH FATHER"; f.allow = "autoplay; fullscreen";
      demo.parentElement.replaceChildren(f);
    });
    if (button) button.addEventListener("click", function () {
      var f = document.querySelector(".demo-box iframe");
      if (f) f.contentWindow.location.reload();
    });
  }

  // ---------- The screenshots open large over the page, with arrows to go through them. ----------
  var viewer = document.querySelector(".viewer");
  if (!viewer) return;
  var big = viewer.querySelector("img");
  var shots = $$("[data-big]"), at = 0;
  function show(i) {
    at = (i + shots.length) % shots.length;
    big.src = shots[at].getAttribute("href");
    big.alt = shots[at].querySelector("img").alt;
    big.style.animation = "none"; void big.offsetWidth; big.style.animation = "";
    viewer.hidden = false;
  }
  function close() { viewer.hidden = true; big.removeAttribute("src"); }
  shots.forEach(function (link, i) {
    link.addEventListener("click", function (event) { event.preventDefault(); show(i); });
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
