// The language: a saved choice, else the browser's (Turkish for Turkish, English for everyone else).
(function () {
  var html = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  var lang = saved || ((navigator.language || "tr").toLowerCase().indexOf("tr") === 0 ? "tr" : "en");
  // The game's pictures: Turkish ones in img/, English ones (the game run in English) in img/en/.
  function pictures() {
    var en = lang === "en";
    document.querySelectorAll("[data-big]").forEach(function (link) {
      var img = link.querySelector("img");
      [[link, "href"], [img, "src"]].forEach(function (pair) {
        var path = pair[0].getAttribute(pair[1]).replace(/^img\/en\//, "img/");
        pair[0].setAttribute(pair[1], en ? path.replace(/^img\//, "img/en/") : path);
      });
    });
  }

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

  // The screenshots open large over the page.
  var viewer = document.querySelector(".viewer");
  if (!viewer) return;
  var big = viewer.querySelector("img");
  function close() { viewer.hidden = true; big.removeAttribute("src"); }
  document.querySelectorAll("[data-big]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      big.src = link.getAttribute("href");
      big.alt = link.querySelector("img").alt;
      viewer.hidden = false;
    });
  });
  viewer.addEventListener("click", close);
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") close(); });
})();
