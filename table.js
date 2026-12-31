// The home page is the game's table. A press on a place flies the camera there and opens its window; the flights, the cards, the round and the
// characters are short films of the game (video/masa), each by day and by night (g-), laid over one another so that no gap shows between two.
// Their names: hub = the whole table; in-, out-, dur- + a place's clip = the way there, the way back, staying there; kin-, kout-, kdur- + a character =
// the same for one of the eight; ks-0..6 and kt-1..7 = from a character to the next and to the one before; kart- + a card; tur-1..7 = the round.
(() => {
  const html = document.documentElement, body = document.body;
  const $ = (q, root = document) => root.querySelector(q), $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const BAND = matchMedia("(max-aspect-ratio: 5/4), (max-width: 1000px) and (min-height: 521px)");   // as in styles.css: the table in the upper half, the window under it
  const LOW = matchMedia("(max-height: 520px)");                                                      // a phone on its side
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // clip: the films' name; at: the part of the picture's width that a narrow screen keeps in its middle; left: the window stands on the left
  const PLACES = { how: { clip: "baslangic", at: .42 }, characters: { clip: "kadro", at: .5 }, cards: { clip: "kumarhane", at: .36 }, news: { clip: "santiye", at: .34 }, help: { clip: "karakol", at: .32 }, discord: { clip: "otogar", at: .66, left: true } };
  const CAST = ["aras", "kaan", "deniz", "necdet", "baron", "ece", "leyla", "ada"];
  const STEP_AT = [0, .3, .3, .36, .28, .3, .27, .4];
  const frame = $("#frame"), reel = $("#reel"), cloud = $("#cloud"), title = $("#title"), films = $("#films"), dice = $("#dice"), back = $("#back");
  const night = () => html.classList.contains("night"), named = n => (night() ? "g-" : "") + n;
  const name = place => $(`.bar nav [data-go="${place}"]`).textContent;

  let here = "", who = 0, step = 0;   // the place the camera is at ("" = over the whole table), the character in front (1-8), the round's step being shown
  let busy = false, asked = null;     // the camera is on its way; what was pressed meanwhile
  let home = true;                    // the camera stands where the place's own films begin, so the next film can follow without a cloud
  let ticket = 0;                     // of the newest wish: a film that ends after a newer wish leads to nothing
  let still = CALM, blocked = false;  // only pictures: asked for by the visitor, or the browser lets no film start by itself (a phone saving power)

  // ---------- The films ----------
  const kept = {};                    // films fetched beforehand, so that they start at once
  async function keep(clip) {
    const n = named(clip);
    if (still || kept[n] !== undefined || navigator.connection?.saveData) return;
    kept[n] = "";
    try { const r = await fetch(`/video/masa/${n}.mp4`); if (r.ok) kept[n] = URL.createObjectURL(await r.blob()); else delete kept[n]; } catch { delete kept[n]; }
  }
  const layers = [0, 1, 2, 3].map(() => { const v = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.disablePictureInPicture = true; v.setAttribute("playsinline", ""); v.tabIndex = -1; v.setAttribute("aria-hidden", "true"); reel.append(v); return v; });
  let on = null, top = 1, number = 0, newest = 0;
  /* Brings a film over the one on screen as soon as its first picture is there. When two are on their way the one asked for later wins. */
  async function show(clip, { loop = false, fade = .22, at = 0, speed = 1 } = {}) {
    if (still && on && /^(in|out|kin|kout|ks|kt)-/.test(clip)) return on;   // of the ways there is no picture
    const v = layers.filter(l => l !== on).sort((a, b) => (a.dataset.top || 0) - (b.dataset.top || 0))[0], mine = ++number;
    v.dataset.top = ++top; v.getAnimations?.().forEach(a => a.cancel()); v.pause(); v.style.opacity = 0; v.loop = loop; v.dataset.clip = clip;
    const picture = () => { v.poster = `/img/masa/${named(clip)}.webp`; };
    if (still) { v.removeAttribute("src"); v.load(); picture(); await wait(60); }
    else {
      v.removeAttribute("poster"); v.src = kept[named(clip)] || `/video/masa/${named(clip)}.mp4`; v.playbackRate = speed; if (at) v.currentTime = at;
      await new Promise(done => {
        const t = setTimeout(done, 8000), end = () => { clearTimeout(t); done(); };
        v.addEventListener("playing", end, { once: true }); v.addEventListener("error", end, { once: true });
        v.play().catch(e => { if (e.name === "NotAllowedError") { still = blocked = true; picture(); } if (e.name !== "AbortError") end(); });
      });
      v.playbackRate = speed;
    }
    if (mine < newest) { v.pause(); return v; }
    newest = mine;
    const old = on, was = old?.dataset.top;
    v.dataset.top = v.style.zIndex = ++top; v.style.opacity = 1; on = v;
    if (fade && !still) v.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: fade * 1000 });
    setTimeout(() => { if (old && old !== on && old.dataset.top === was) { old.pause(); old.style.opacity = 0; } }, fade * 1000 + 60);
    return v;
  }
  /* Waits for a film's end; if day turned to night meanwhile, for the end of the same film in the other light. */
  const ended = v => still ? wait(/^kart-/.test(v.dataset.clip) ? 3500 : 200) : v.error ? wait(200) : new Promise(done => {
    const clip = v.dataset.clip; let seen = -1, stuck = 0;
    const t = setInterval(() => {
      if (on.dataset.clip !== clip || on.ended) { clearInterval(t); done(); }
      else if (on.currentTime !== seen) { seen = on.currentTime; stuck = 0; }
      else if (++stuck > 90 && !films.open) { clearInterval(t); done(); }
    }, 40);
  });
  async function throughCloud(change) { cloud.classList.add("on"); await wait(still ? 0 : 480); await change(); cloud.classList.remove("on"); }
  const whole = () => show("hub", { loop: true, fade: .3 });
  /* What is pressed while the camera is on its way is done on arrival, and the way goes faster. */
  const later = wish => { asked = wish; if (on) on.playbackRate = 2.2; };
  const arrived = () => { busy = false; const wish = asked; asked = null; wish?.(); };

  // ---------- Where the picture of the table stands on the screen ----------
  let size = {};
  function place() {
    const W = innerWidth, H = innerHeight, band = BAND.matches; let w, h, x, y;
    if (!band) { w = Math.max(H * 16 / 9, Math.min(W * 1.1, H * 1.06 * 16 / 9)); h = w * 9 / 16; x = w > W * 1.2 ? (W - w) / 2 : Math.max(0, W - w); y = (H - h) * .3; }
    else if (!here) { w = W > 700 ? W * 1.35 : Math.max(W * 1.6, Math.min(H * .9, W * 1.9)); h = w * 9 / 16; x = (W - w) / 2; y = Math.max(size.under || 0, Math.min((H - h) / 2 + 50, H - 80 - h * .86)); }
    else {
      const all = here === "characters" && !who;
      h = H * .54; w = h * 16 / 9; if (all) { w = W * 1.22; h = w * 9 / 16; } if (w < W) { w = W; h = w * 9 / 16; }
      x = Math.min(0, Math.max(W - w, W / 2 - w * (all ? .445 : who ? .27 : step ? STEP_AT[step] : PLACES[here].at))); y = all ? Math.max(110, (H - 300) * .55 - h * .5) : 0;
    }
    size = { ...size, w, h, x, y };
    body.classList.toggle("narrow", !band && w < W - 2);
    Object.assign(frame.style, { width: w + "px", height: h + "px", left: x + "px", top: y + "px" });
    for (const p of $$(".pin")) { const mid = p.dataset.x * w + x, half = p.offsetWidth / 2 + 8; p.style.marginLeft = band ? Math.max(half, Math.min(W - half, mid)) - mid + "px" : ""; }
  }
  /* The box of a place's sign as it will stand, even while the picture is still moving there. */
  const signBox = go => {
    const p = $(go === "watch" ? ".pin.red" : `.pin[data-go="${go}"]`), css = getComputedStyle(p), w = p.offsetWidth, x = p.dataset.x * size.w + size.x + (parseFloat(css.marginLeft) || 0), y = parseFloat(p.style.top) / 100 * size.h + size.y + (parseFloat(css.marginTop) || 0);
    return { left: x - w / 2, right: x + w / 2, top: y - p.offsetHeight, bottom: y };
  };
  /* Every language's words fit: the title in the free sky, the signs beside one another. (The bar and the ribbons: main.js) */
  function fit() {
    const W = innerWidth, band = BAND.matches, set = (e, n, v) => e.style.setProperty(n, v);
    if (here) return;
    const h1 = $("h1", title), gild = $(".gild", h1), p = $("p", title), keys = $("div", title); let f = 1;
    const words = () => { const r = [...gild.getClientRects()]; return { right: Math.max(...r.map(b => b.right)), bottom: Math.max(...r.map(b => b.bottom)) }; };
    set(title, "--fit", 1); set(title, "--keys", 1); set(frame, "--sign", 1); p.style.maxWidth = ""; p.hidden = false;
    if (band) {
      const least = $(".pin").offsetHeight;
      for (; f > .5; f -= .04) { set(title, "--fit", f); if (words().right <= W - 14 && h1.scrollWidth <= h1.clientWidth + 1 && h1.offsetHeight <= Math.max(112, innerHeight * .16)) break; }
      for (let k = 1; k > .7 && Math.max(...[...keys.children].map(b => b.getBoundingClientRect().right)) > W - 14 | keys.lastElementChild.offsetTop > keys.firstElementChild.offsetTop + 9; k -= .04) set(title, "--keys", k);
      size.under = keys.getBoundingClientRect().bottom + least + 6 - .215 * size.h;
      place();
      const near = [["news", "characters"], ["help", "news"], ["help", "cards"], ["characters", "how"], ["discord", "cards"], ["watch", "cards"], ["watch", "discord"]];
      for (let s = 1; s > .74 && near.some(([a, b]) => { const p = signBox(a), q = signBox(b); return p.right > q.left + 2 && q.right > p.left + 2 && p.bottom > q.top + 1 && q.bottom > p.top + 1; }); s -= .04) { set(frame, "--sign", s); place(); }
      return;
    }
    const help = signBox("help"), cards = signBox("cards"), left = title.getBoundingClientRect().left;
    /* narrow lines at a good size first, wider ones when the words are too many for that */
    const free = (from, to, wides) => { for (f = from; f > to; f -= .04) for (const wide of wides) { set(title, "--fit", f); set(title, "--wide", wide + "em"); const b = words(); if (b.right < cards.left - 14 && (b.bottom < help.top - 10 || b.right < help.left - 10)) return true; } };
    free(1, .8, [8.6, 11.5]) || free(1, .45, [8.6, 10, 11.5, 13.5, 15]);
    const news = signBox("news"), edge = size.x + size.w * .19, beside = e => { const b = e.getBoundingClientRect(); return Math.min(...[help, news].filter(s => s.top < b.bottom + 8 && s.bottom > b.top - 8).map(s => s.left), b.bottom > help.top ? Math.max(edge, help.left) : 1e9) - left - 12; };
    let wide = 270; do p.style.maxWidth = wide + "px"; while (p.offsetWidth > beside(p) && (wide -= 8) > 124);
    p.hidden = wide <= 124 || p.offsetHeight > innerHeight * .2;
    for (let k = 1; k > .62 && [...keys.children].some(b => b.offsetWidth > beside(b) + 14); k -= .04) set(title, "--keys", k);
  }
  const settle = () => { place(); fit(); };
  addEventListener("resize", settle); document.fonts?.ready.then(settle);

  // ---------- The windows ----------
  function open(id) {
    for (const w of $$(".window")) w.classList.toggle("on", w.id === id);
    const pane = id && $(`#${id} .pane`); if (pane) { pane.scrollTop = 0; for (const i of $$("img[data-src]", pane)) { i.src = i.dataset.src; i.removeAttribute("data-src"); } }
  }
  const shut = () => { open(""); body.classList.remove("cast"); };
  const mark = () => $$(".bar nav a").forEach(a => a.dataset.go === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  const address = u => { try { history.pushState(0, "", u); } catch {} };

  // ---------- From the table to a place and back ----------
  /* Up over the whole table: flying when the camera stands where the way begins, else through a cloud. */
  async function rise(fast) {
    const from = here; shut(); ticket++;
    if ((home || who) && !still) {
      if (who) { await ended(await show("kout-" + CAST[who - 1], { speed: 1.5 })); who = 0; }
      const v = await show("out-" + PLACES[from].clip, { speed: fast ? 1.6 : 1 }); here = ""; step = 0; place(); await ended(v);
    } else await throughCloud(async () => { here = ""; who = step = 0; body.classList.remove("moves"); place(); await whole(); body.classList.add("moves"); });
    here = ""; who = step = 0; home = true;
  }
  async function toTable() {
    if (busy) return later(toTable);
    if (!here) return;
    busy = true; await rise(); settle(); if (on?.dataset.clip !== "hub") await whole();
    body.classList.remove("away"); mark(); if (location.hash) address(location.pathname + location.search); arrived();
  }
  async function go(id, quiet) {
    if (!PLACES[id]) return;
    if (busy) return later(() => go(id, quiet));
    if (id === here) { if (who) return everyone(); if (!step) return; }
    busy = true; const p = PLACES[id], signs = $$(`[data-go="${id}"]`); signs.forEach(s => s.setAttribute("aria-busy", "true"));
    if (here) await rise(true);
    body.classList.add("away"); body.classList.toggle("mirrored", !!p.left);
    const v = await show("in-" + p.clip); signs.forEach(s => s.removeAttribute("aria-busy")); here = id; place(); mark(); if (!quiet) address("#" + id);
    setTimeout(() => { if (here !== id) return; if (id === "characters" && !BAND.matches) body.classList.add("cast"); else open(id); }, still ? 0 : 1300);
    await ended(v); await show("dur-" + p.clip, { loop: true }); home = true; arrived();
  }

  // ---------- The eight characters: the chosen one steps forward, the camera walks to the next ----------
  const people = $("#characters"), sign = $("h2", people);
  function present(i) {
    $$(".person", people).forEach((p, j) => p.classList.toggle("on", j === i)); $$(".faces button", people).forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    people.classList.toggle("one", i >= 0); sign.textContent = i < 0 ? sign.dataset.all : $$(".person", people)[i].dataset.name; document.dispatchEvent(new Event("ribbons"));
    if (i >= 0 || BAND.matches) open("characters");
  }
  async function choose(i) {
    if (here !== "characters") return;
    i = (i + 8) % 8; if (busy) return later(() => choose(i)); if (who === i + 1) return;
    busy = true; const before = who - 1, n = CAST[i]; body.classList.remove("cast"); let v;
    if (before < 0) { v = await show("kin-" + n); who = i + 1; place(); setTimeout(() => present(i), still ? 0 : 900); }
    else if (Math.abs(before - i) === 1) { v = await show(i > before ? "ks-" + before : "kt-" + before); who = i + 1; present(i); }
    else { await ended(await show("kout-" + CAST[before], { speed: 1.7 })); v = await show("kin-" + n, { speed: 1.4 }); who = i + 1; present(i); }
    await ended(v); await show("kdur-" + n, { loop: true }); arrived();
  }
  async function everyone() {
    if (busy) return later(everyone); if (!who) return;
    busy = true; const v = await show("kout-" + CAST[who - 1]); who = 0; shut(); place(); await ended(v); await show("dur-kadro", { loop: true });
    if (BAND.matches) present(-1); else body.classList.add("cast"); arrived();
  }

  // ---------- A pressed card is played on the table ----------
  async function play(kind) {
    if (here !== "cards") return; if (busy) return later(() => play(kind));
    const mine = ++ticket, mark = k => $$("[data-card]").forEach(c => c.setAttribute("aria-pressed", c.dataset.card === k)); mark(kind); let v;
    const start = async () => { v = await show("kart-" + kind); };
    if (home) await start(); else await throughCloud(start); if (mine !== ticket) return;
    home = false; await ended(v); if (mine !== ticket) return;
    await show("dur-kumarhane", { loop: true, fade: .35 }); if (mine !== ticket) return; home = true; mark("");
  }

  // ---------- One round in seven steps: after one comes the next ----------
  const steps = $$("#how .steps button");
  async function watch(n) {
    if (here !== "how") return; if (busy) return later(() => watch(n));
    const mine = ++ticket, follows = (n === 1 && home) || (step === n - 1 && on?.dataset.clip === "tur-" + (n - 1) && (on.ended || still)), b = steps[n - 1]; let v;
    steps.forEach(s => { s.removeAttribute("aria-current"); s.style.setProperty("--done", 0); }); b.setAttribute("aria-current", "step"); b.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    const start = async () => { v = await show("tur-" + n); step = n; place(); };
    if (follows) await start(); else await throughCloud(start); if (mine !== ticket) return; home = false;
    (function tick() { if (mine !== ticket || !on.duration) return; if (on.dataset.clip === "tur-" + n) b.style.setProperty("--done", on.currentTime / on.duration); if (!on.ended) requestAnimationFrame(tick); })();
    if (n < 7) keep("tur-" + (n + 1));
    await ended(v); if (mine !== ticket || still) return; await wait(1500); if (mine !== ticket) return;
    if (n < 7) return watch(n + 1);
    await throughCloud(async () => { step = 0; place(); await show("dur-baslangic", { loop: true }); }); if (mine !== ticket) return;
    home = true; steps.forEach(s => s.removeAttribute("aria-current"));
  }

  // ---------- Day turns to night in the same moment of the same film ----------
  document.addEventListener("light", async () => {
    const e = on; if (!e) return; if (still) return void show(e.dataset.clip, { loop: e.loop });
    const over = e.ended, v = await show(e.dataset.clip, { loop: e.loop, fade: .9, at: Math.max(0, Math.min(e.currentTime + .12, (e.duration || 9) - .05)) }); if (over) v.pause(); if (e.loop) fetchWays();
  });

  // ---------- The dice choose a place ----------
  const DOTS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }, FACE = { 1: "", 2: "rotateY(90deg)", 3: "rotateX(90deg)", 4: "rotateX(-90deg)", 5: "rotateY(-90deg)", 6: "rotateY(180deg)" }, TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  $("div", dice).innerHTML = ["", " red"].map(c => `<div class="die${c}">${[1, 2, 3, 4, 5, 6].map(n => `<i style="transform:${FACE[n]} translateZ(var(--half,48px))">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => DOTS[n].includes(d) ? "<s></s>" : "<u></u>").join("")}</i>`).join("")}</div>`).join("");
  let throws = 0, last = -1;
  $("#roll").addEventListener("click", async () => {
    if (busy || dice.classList.contains("on")) return;
    throws++; let two, k; do { two = [0, 0].map(() => 1 + Math.floor(Math.random() * 6)); k = (two[0] + two[1]) % 6; } while (k === last); last = k;
    const id = Object.keys(PLACES)[k]; keep("in-" + PLACES[id].clip); dice.classList.remove("done"); dice.classList.add("on"); body.classList.add("rolling");
    $$(".die").forEach((d, i) => { d.style.setProperty("--half", d.offsetWidth / 2 - 1 + "px"); const [x, y] = TURN[two[i]]; d.style.transform = `rotateX(${x + 720 * throws - 16}deg) rotateY(${y + 720 * throws * (i ? 1 : -1) + 18}deg)`; });
    await wait(still ? 200 : 1050); $("p", dice).textContent = dice.dataset.text.replace("{0}", two[0] + two[1]).replace("{1}", name(id)); dice.classList.add("done");
    await wait(1100); dice.classList.remove("on"); body.classList.remove("rolling"); go(id);
  });

  // ---------- The film window ----------
  const screen = $("video", films);
  function cinema(i, from) {
    const list = $$("[data-film]", films), b = list[i] || list[0], r = from?.getBoundingClientRect();
    if (r) { films.style.setProperty("--fx", r.x + r.width / 2 - innerWidth / 2 + "px"); films.style.setProperty("--fy", r.y + r.height / 2 - innerHeight / 2 + "px"); }
    if (!films.open) { films.showModal(); if (on?.loop) on.pause(); }
    list.forEach(f => f.setAttribute("aria-current", f === b)); screen.poster = b.dataset.cover; screen.src = b.dataset.film; screen.play().catch(() => {});
  }
  films.addEventListener("close", () => { screen.pause(); screen.removeAttribute("src"); screen.load(); if (on?.loop && !still) on.play().catch(() => {}); if (location.hash === "#watch") address(location.pathname + location.search); });
  films.addEventListener("click", e => { const f = e.target.closest("[data-film]"); if (f) cinema($$("[data-film]", films).indexOf(f)); else if (e.target === films || e.target.closest("[data-close]")) films.close(); });

  // ---------- Presses, keys and the browser's Back ----------
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const near = q => e.target.closest(q); let b;
    if (blocked) { blocked = false; still = CALM; }     // a press may start films where the page may not
    if (b = near("[data-go]")) { e.preventDefault(); go(b.dataset.go); }
    else if (near("[data-home]")) { e.preventDefault(); toTable(); }
    else if (b = near("[data-watch]")) { e.preventDefault(); cinema(+b.dataset.watch, b); }
    else if (b = near("[data-who]")) choose(+b.dataset.who);
    else if (b = near("[data-walk]")) choose(who - 1 + +b.dataset.walk);
    else if (near("button[data-all]")) everyone();
    else if (b = near("[data-card]")) play(b.dataset.card);
    else if (b = near("[data-step]")) watch(+b.dataset.step);
  });
  addEventListener("keydown", e => {
    if (films.open) return; if (e.key === "Escape") toTable();
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    if (who) choose(who - 1 + d); else if (here === "characters") choose(d > 0 ? 0 : 7); else if (step && step + d > 0 && step + d < 8) watch(step + d);
  });
  const follow = () => { const id = location.hash.slice(1); if (PLACES[id]) go(id, true); else if (id === "watch") cinema(0); else toTable(); };
  addEventListener("popstate", follow);
  BAND.addEventListener("change", () => { if (here === "characters" && !who && !busy) { body.classList.toggle("cast", !BAND.matches); if (BAND.matches) present(-1); else open(""); } });

  // ---------- The beginning ----------
  /* The ways to the places are fetched beforehand, but not over a phone's own connection: there each film begins to play as it comes in. */
  async function fetchWays() { const net = navigator.connection; if (/2g|3g/.test(net?.effectiveType) || (matchMedia("(pointer: coarse)").matches && net?.type !== "wifi")) return; for (const id in PLACES) { await wait(500); await keep("in-" + PLACES[id].clip); } }
  settle(); body.classList.add("ready");
  whole().then(async () => { reel.style.background = "none"; settle(); requestAnimationFrame(() => body.classList.add("moves")); const id = location.hash.slice(1); if (PLACES[id]) await go(id, true); else if (id === "watch") cinema(0); fetchWays(); });
})();
