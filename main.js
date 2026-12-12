(function () {
  var html = document.documentElement;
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
  var sky = document.querySelector(".support .skyline");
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
    if (sky && !still) {
      var box = sky.parentElement.getBoundingClientRect();
      sky.style.setProperty("--sky", Math.max(0, box.bottom - window.innerHeight) * 0.25 + "px");
    }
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

  // ---------- The cities' ticker runs round without a seam: its text twice over. ----------
  $$(".ticker-row").forEach(function (row) {
    $$("span", row).forEach(function (s) { row.appendChild(s.cloneNode(true)); });
  });

  // ---------- A gold light follows the pointer over a card; the pictures tilt towards it. ----------
  $$(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });
  if (!still) {
    $$(".gallery a").forEach(function (a) {
      a.addEventListener("pointermove", function (e) {
        var r = a.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        a.style.setProperty("--ry", x * 10 + "deg");
        a.style.setProperty("--rx", -y * 8 + "deg");
      });
      a.addEventListener("pointerleave", function () { a.style.setProperty("--ry", "0deg"); a.style.setProperty("--rx", "0deg"); });
    });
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
      $$("video").forEach(function (v) { if (v !== tvideo && !v.classList.contains("hero-video")) v.pause(); });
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

  // ---------- The game plays behind the hero, without sound; still with reduced motion or data saver. ----------
  var heroVideo = document.querySelector(".hero-video");
  if (heroVideo && (still || (navigator.connection && navigator.connection.saveData))) {
    heroVideo.removeAttribute("autoplay"); heroVideo.preload = "none"; heroVideo.pause();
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

  // ---------- Gold coins and banknotes falling through the office. ----------
  var canvas = document.querySelector(".hero-rain");
  if (canvas && !still && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, things = [], running = true, last = 0;
    function size() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(top) {
      var depth = 0.35 + Math.random() * 0.65;
      return {
        note: Math.random() < 0.35,
        x: W * (0.3 + Math.random() * 0.75),
        y: top ? -40 - Math.random() * 60 : Math.random() * H,
        s: depth,
        vy: 40 + 90 * depth,
        vx: (Math.random() - 0.5) * 24,
        a: Math.random() * Math.PI * 2, va: (Math.random() - 0.5) * 2.4,
        f: Math.random() * Math.PI * 2, vf: 2 + Math.random() * 4,
        sway: Math.random() * Math.PI * 2
      };
    }
    function coin(p) {
      var r = 15 * p.s, flip = Math.cos(p.f);
      ctx.scale(Math.max(0.12, Math.abs(flip)), 1);
      var g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, "#fff0b0"); g.addColorStop(0.45, flip > 0 ? "#e3b64a" : "#c99a32"); g.addColorStop(1, "#7a5212");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(90,60,10,.8)"; ctx.lineWidth = 1.2 * p.s;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(90,60,10,.9)";
      ctx.font = "bold " + Math.round(r * 1.1) + "px Nunito, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("$", 0, r * 0.06);
    }
    function note(p) {
      var w = 62 * p.s, h = 30 * p.s, flip = Math.cos(p.f);
      ctx.scale(1, Math.max(0.15, Math.abs(flip)));
      ctx.fillStyle = flip > 0 ? "#3f9a52" : "#2f7a40";
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = "rgba(210,240,200,.55)"; ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2 + 2.5 * p.s, -h / 2 + 2.5 * p.s, w - 5 * p.s, h - 5 * p.s);
      ctx.fillStyle = "rgba(240,230,190,.85)";
      ctx.fillRect(-w * 0.08, -h / 2, w * 0.16, h);
      ctx.fillStyle = "rgba(210,240,200,.7)";
      ctx.beginPath(); ctx.arc(-w * 0.28, 0, h * 0.22, 0, Math.PI * 2); ctx.fill();
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < things.length; i++) {
        var p = things[i];
        p.sway += dt;
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.sway * 1.3) * (p.note ? 30 : 10)) * dt;
        p.a += p.va * dt * (p.note ? 0.6 : 1);
        p.f += p.vf * dt;
        if (p.y > H + 50) things[i] = make(true);
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.55 * p.s;
        ctx.translate(p.x, p.y); ctx.rotate(p.a);
        if (p.note) note(p); else coin(p);
        ctx.restore();
      }
      requestAnimationFrame(frame);
    }
    size();
    var count = W < 700 ? 18 : 42;
    for (var i = 0; i < count; i++) things.push(make(false));
    things.sort(function (a, b) { return a.s - b.s; });
    window.addEventListener("resize", size);
    var hero = document.querySelector(".hero");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        var was = running; running = e[0].isIntersecting;
        if (running && !was) { last = 0; requestAnimationFrame(frame); }
      }).observe(hero);
    }
    requestAnimationFrame(frame);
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
