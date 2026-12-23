/* Menu déroulant sur mobile : bouton « Menu », fermeture par Échap ou en revenant à la largeur d'ordinateur. */
(function () {
  var button = document.querySelector(".nav-toggle"), nav = document.getElementById("menu");
  if (!button || !nav) return;
  function set(open) {
    nav.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
  }
  button.addEventListener("click", function () { set(button.getAttribute("aria-expanded") !== "true"); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && button.getAttribute("aria-expanded") === "true") { set(false); button.focus(); }
  });
  window.matchMedia("(min-width: 992px)").addEventListener("change", function (e) { if (e.matches) set(false); });
})();

/* Graphiques plus larges que l'écran : on montre d'abord la période la plus récente. */
document.querySelectorAll(".chart-scroll").forEach(function (el) { el.scrollLeft = el.scrollWidth; });
