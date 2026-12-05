// Filtres combinables (thème ET niveau) de la page Sujets. Sans JavaScript, chaque filtre
// reste un lien vers la page du tag.
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll("#liste-sujets .card"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var status = document.querySelector(".filter-status");
  var empty = document.getElementById("aucun-sujet");
  var field = { theme: "axes", niveau: "levels" };
  var params = new URLSearchParams(location.search);
  var state = { theme: params.get("theme") || "", niveau: params.get("niveau") || "" };

  function has(card, filter, value) {
    return !value || (" " + card.dataset[field[filter]] + " ").indexOf(" " + value + " ") >= 0;
  }
  function matches(card, override) {
    var s = Object.assign({}, state, override || {});
    return has(card, "theme", s.theme) && has(card, "niveau", s.niveau);
  }
  function label(filter) {
    if (!state[filter]) return "";
    var c = chips.filter(function (x) { return x.dataset.filter === filter && x.dataset.value === state[filter]; })[0];
    return c ? c.firstChild.textContent : "";
  }
  function update() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) shown++;
    });
    chips.forEach(function (chip) {
      var f = chip.dataset.filter, v = chip.dataset.value, o = {};
      o[f] = v;
      var n = cards.filter(function (card) { return matches(card, o); }).length;
      chip.querySelector(".count").textContent = n;
      chip.classList.toggle("is-empty", n === 0);
      chip.setAttribute("aria-pressed", state[f] === v ? "true" : "false");
    });
    var parts = [label("theme"), label("niveau")].filter(Boolean);
    status.textContent = parts.length ? shown + " sujet" + (shown > 1 ? "s" : "") + " · " + parts.join(" + ") : "";
    empty.hidden = shown > 0;
    var q = new URLSearchParams();
    if (state.theme) q.set("theme", state.theme);
    if (state.niveau) q.set("niveau", state.niveau);
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : ""));
  }
  chips.forEach(function (chip) {
    chip.setAttribute("role", "button");
    chip.addEventListener("click", function (e) {
      e.preventDefault();
      var f = chip.dataset.filter, v = chip.dataset.value;
      state[f] = state[f] === v ? "" : v;
      update();
    });
  });
  update();
})();
