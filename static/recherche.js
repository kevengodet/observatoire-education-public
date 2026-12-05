// Recherche côté client sur /recherche.json : insensible à la casse et aux accents, tous les mots
// doivent être présents ; le titre compte plus que le résumé, qui compte plus que le reste.
(function () {
  var form = document.getElementById("recherche"), input = document.getElementById("q");
  var list = document.getElementById("resultats"), status = document.getElementById("statut");
  var index = null;

  function norm(s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function highlight(text, terms) {
    var n = norm(text), marks = [];
    terms.forEach(function (t) {
      var i = n.indexOf(t);
      while (i >= 0) { marks.push([i, i + t.length]); i = n.indexOf(t, i + t.length); }
    });
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(text.slice(pos, m[0])) + "<mark>" + esc(text.slice(m[0], m[1])) + "</mark>";
      pos = m[1];
    });
    return out + esc(text.slice(pos));
  }
  function search(q) {
    var terms = norm(q).split(/[^a-z0-9]+/).filter(function (t) { return t.length > 1; });
    list.innerHTML = "";
    if (!terms.length) { status.textContent = ""; return; }
    var hits = index.map(function (it) {
      var t = norm(it.t), s = norm(it.s), b = norm(it.b), score = 0;
      for (var i = 0; i < terms.length; i++) {
        var w = terms[i], sc = (t.indexOf(w) >= 0 ? 6 : 0) + (s.indexOf(w) >= 0 ? 3 : 0) + (b.indexOf(w) >= 0 ? 1 : 0);
        if (!sc) return null;
        score += sc;
      }
      return { it: it, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || (b.it.d > a.it.d ? 1 : -1); });
    status.textContent = hits.length ? hits.length + " résultat" + (hits.length > 1 ? "s" : "")
                                     : "Aucun résultat. Essayez un autre mot, ou parcourez les sujets.";
    hits.slice(0, 50).forEach(function (h) {
      var li = document.createElement("li"), s = h.it.s.length > 260 ? h.it.s.slice(0, 260) + "…" : h.it.s;
      li.innerHTML = '<span class="kind">' + esc(h.it.k) + "</span>" +
        '<a href="' + esc(h.it.u) + '">' + highlight(h.it.t, terms) + "</a><p>" + highlight(s, terms) + "</p>";
      list.appendChild(li);
    });
  }
  function run() {
    var q = input.value.trim();
    history.replaceState(null, "", location.pathname + (q ? "?q=" + encodeURIComponent(q) : ""));
    if (index) search(q);
  }
  input.value = new URLSearchParams(location.search).get("q") || "";
  form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  var timer;
  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 150); });
  fetch("/recherche.json").then(function (r) { return r.json(); }).then(function (data) {
    index = data;
    search(input.value.trim());
  }).catch(function () { status.textContent = "La recherche est momentanément indisponible."; });
})();
