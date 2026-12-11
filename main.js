// The language: a saved choice, else the browser's (Turkish for Turkish, English for everyone else).
(function () {
  var html = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  var lang = saved || ((navigator.language || "tr").toLowerCase().indexOf("tr") === 0 ? "tr" : "en");
  html.lang = lang;

  var button = document.querySelector(".lang");
  if (button) {
    button.addEventListener("click", function () {
      lang = html.lang === "tr" ? "en" : "tr";
      html.lang = lang;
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
