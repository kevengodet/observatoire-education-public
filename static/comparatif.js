// Filtres d'un comparatif : « non » écarte la solution, « ? » (non vérifié) la range sous « Peut-être ».
(function () {
  var form = document.querySelector("fieldset.filters");
  if (!form) return;
  var main = document.getElementById("solutions"), maybe = document.getElementById("maybe");
  var title = document.getElementById("peut-etre"), out = document.getElementById("excluded");
  var count = form.querySelector("[aria-live]");
  var cards = Array.prototype.slice.call(main.children);
  form.hidden = false;
  function update() {
    var wanted = Array.prototype.slice.call(form.querySelectorAll("input:checked")).map(function (i) { return i; });
    var yes = 0, unsure = 0, excluded = [];
    cards.forEach(function (card) {
      var values = wanted.map(function (i) { return card.getAttribute("data-" + i.value); });
      var no = wanted.filter(function (i, n) { return values[n] === "non"; });
      card.hidden = no.length > 0;
      if (no.length) {
        excluded.push(card.dataset.name + " (" + no.map(function (i) { return i.parentNode.textContent.trim().toLowerCase(); }).join(", ") + ")");
      } else if (values.indexOf("?") >= 0) { unsure++; maybe.appendChild(card); }
      else { yes++; main.appendChild(card); }
    });
    title.hidden = !unsure;
    count.textContent = wanted.length ? yes + " solution" + (yes > 1 ? "s" : "") + " sur " + cards.length + " répondent à vos critères" : "";
    out.textContent = excluded.length ? "Écartées : " + excluded.join(" ; ") + "." : "";
  }
  form.addEventListener("change", update);
  update();
})();
