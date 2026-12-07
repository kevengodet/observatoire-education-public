// Répertoire des ressources : recherche, filtres combinables, tri et pagination, sur
// /ressources.json. Sans JavaScript, la page montre les ressources les plus récentes.
(function () {
  var list = document.getElementById("liste-ressources");
  var more = document.getElementById("plus-ressources");
  var empty = document.getElementById("aucune-ressource");
  var status = document.querySelector(".filter-status");
  var input = document.getElementById("rq");
  var sort = document.getElementById("tri");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var PAGE = 60;
  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
                "septembre", "octobre", "novembre", "décembre"];
  var params = new URLSearchParams(location.search);
  var state = { q: params.get("q") || "", tri: params.get("tri") || "recentes", shown: PAGE,
                type: params.get("type") || "", discipline: params.get("discipline") || "",
                niveau: params.get("niveau") || "", origine: params.get("origine") || "",
                periode: params.get("periode") || "" };
  var FILTERS = ["type", "discipline", "niveau", "origine", "periode"];
  var items = [];

  function labels(filter) {
    var out = {};
    chips.forEach(function (c) { if (c.dataset.filter === filter) out[c.dataset.value] = c.firstChild.textContent; });
    return out;
  }
  var DISC = labels("discipline");
  var LEVEL_ALL = { maternelle: "Maternelle", elementaire: "Élémentaire", college: "Collège", lycee_general: "Lycée",
                    lycee_pro: "Voie professionnelle", superieur: "Supérieur", tous: "Tous niveaux" };

  function plain(s) {
    return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function dateFr(iso) {
    if (!iso) return "";
    var p = iso.split("-"), d = parseInt(p[2], 10);
    return (d === 1 ? "1er" : d) + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0];
  }
  function daysAgo(n) {
    var d = new Date(Date.now() - n * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function spark(h) {
    var top = Math.max.apply(null, h);
    return '<span class="res-spark" aria-hidden="true" title="Citations par mois sur douze mois">' + h.map(function (v) {
      return '<i style="height: ' + (top ? Math.round(100 * v / top) : 0) + '%"></i>';
    }).join("") + "</span>";
  }
  function ref(x, n) {
    return ' <a class="ref" href="' + esc(x.u) + '" title="' + esc(x.b) + '" target="_blank" rel="noopener">[' + n + "]</a>";
  }
  function card(r) {
    var where = r.di.map(function (d) { return DISC[d] || d; })
      .concat(r.l.map(function (l) { return LEVEL_ALL[l] || l; }))
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
    var html = '<article class="card res-card res-' + r.k + '"><div class="card-head"><ul class="tags">' +
      '<li class="tag tag-' + r.k + '">' + (r.k === "outil" ? "Outil" : "Contenu") + "</li>" +
      (r.t ? '<li class="tag tag-level">' + esc(r.t) + "</li>" : "") + "</ul></div>" +
      "<h3>" + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.n) + "</a>" : esc(r.n)) + "</h3>" +
      (r.s ? "<p>" + esc(r.s) + "</p>" : "") +
      (where.length ? '<p class="res-where">' + esc(where.join(" · ")) + "</p>" : "");
    if (r.o !== "partage" && r.c) {
      html += '<p class="res-cited">' + spark(r.h) + "Citée dans " + r.c + " billet" + (r.c > 1 ? "s" : "") +
        " de " + r.nb + " blog" + (r.nb > 1 ? "s" : "") + r.r.map(function (x, i) { return ref(x, i + 1); }).join("") + "</p>";
    } else if (r.o === "partage") {
      html += '<p class="res-cited">Partagée dans un billet' + (r.r[0] ? ref(r.r[0], 1) : "") + "</p>";
    }
    html += '<p class="meta">' + esc(r.on) + " · apparue le " + dateFr(r.a) +
      (r.m && r.m !== r.a ? " · mise à jour le " + dateFr(r.m) : "") + "</p></article>";
    return html;
  }

  function haystack(r) {
    if (!r._h) {
      r._h = plain([r.n, r.s, r.t, r.on].concat(r.di.map(function (d) { return DISC[d] || ""; }),
        r.l.map(function (l) { return LEVEL_ALL[l] || ""; }), r.r.map(function (x) { return x.b; })).join(" "));
    }
    return r._h;
  }
  function keep(r, filter, value) {
    if (!value) return true;
    if (filter === "type") return r.k === value;
    if (filter === "discipline") return r.di.indexOf(value) >= 0;
    if (filter === "niveau") return r.l.indexOf(value) >= 0;
    if (filter === "origine") return r.o === value;
    if (filter === "periode") return r.a >= daysAgo(parseInt(value, 10));
    return true;
  }
  function matches(r, override) {
    var s = Object.assign({}, state, override || {});
    var words = plain(s.q).split(/\s+/).filter(Boolean);
    return FILTERS.every(function (f) { return keep(r, f, s[f]); }) &&
      words.every(function (w) { return haystack(r).indexOf(w) >= 0; });
  }
  function sorted(rows) {
    var key = { recentes: function (r) { return r.a; }, maj: function (r) { return r.m || r.a; } }[state.tri];
    return rows.slice().sort(function (x, y) {
      if (state.tri === "citees" && x.c !== y.c) return y.c - x.c;
      var a = key ? key(x) : x.a, b = key ? key(y) : y.a;
      return a < b ? 1 : a > b ? -1 : y.i - x.i;
    });
  }
  function update() {
    var rows = sorted(items.filter(function (r) { return matches(r); }));
    list.innerHTML = rows.slice(0, state.shown).map(card).join("");
    more.hidden = rows.length <= state.shown;
    empty.hidden = rows.length > 0;
    chips.forEach(function (chip) {
      var f = chip.dataset.filter, v = chip.dataset.value, o = {};
      o[f] = v;
      var n = items.filter(function (r) { return matches(r, o); }).length;
      chip.querySelector(".count").textContent = n;
      chip.classList.toggle("is-empty", n === 0);
      chip.setAttribute("aria-pressed", state[f] === v ? "true" : "false");
    });
    var active = FILTERS.some(function (f) { return state[f]; }) || state.q;
    status.textContent = active ? rows.length + " ressource" + (rows.length > 1 ? "s" : "") : "";
    var q = new URLSearchParams();
    ["q"].concat(FILTERS).forEach(function (f) { if (state[f]) q.set(f, state[f]); });
    if (state.tri !== "recentes") q.set("tri", state.tri);
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : ""));
  }

  input.value = state.q;
  sort.value = state.tri;
  input.form.addEventListener("submit", function (e) {
    e.preventDefault();
  });
  input.addEventListener("input", function () { state.q = input.value; state.shown = PAGE; update(); });
  sort.addEventListener("change", function () { state.tri = sort.value; state.shown = PAGE; update(); });
  more.addEventListener("click", function () { state.shown += PAGE; update(); });
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.dataset.filter, v = chip.dataset.value;
      state[f] = state[f] === v ? "" : v;
      state.shown = PAGE;
      update();
    });
  });
  fetch("/ressources.json").then(function (r) { return r.json(); }).then(function (data) {
    items = data;
    update();
  });
})();
