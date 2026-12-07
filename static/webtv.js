// Web TV : recherche, filtres, tri et lecteur. Sans JavaScript, la page montre les dernières vidéos
// et chaque vignette est un lien vers la vidéo sur sa plateforme.
(function () {
  var list = document.getElementById("liste-videos");
  var status = document.querySelector("#videos .filter-status");
  var empty = document.getElementById("aucune-video");
  var more = document.getElementById("vmore");
  var box = document.getElementById("vfiltres");
  var input = document.getElementById("vq");
  var selects = Array.prototype.slice.call(box.querySelectorAll("select[data-filter]"));
  var L = JSON.parse(document.getElementById("vlabels").textContent);
  var PAGE = 48, shown = PAGE, all = null;
  var FIELD = { theme: "th", niveau: "lv", discipline: "di", format: "f", public: "a", origine: "o" };
  var params = new URLSearchParams(location.search);
  var state = { q: params.get("q") || "", video: params.get("video") || "" };
  selects.forEach(function (s) { state[s.dataset.filter] = params.get(s.dataset.filter) || ""; s.value = state[s.dataset.filter]; });
  input.value = state.q;

  // Lecteur : l'iframe de la plateforme n'est créée qu'au clic.
  list.addEventListener("click", function (e) {
    var a = e.target.closest(".vplay");
    if (!a || !a.dataset.embed) return;
    e.preventDefault();
    var f = document.createElement("iframe");
    f.src = a.dataset.embed;
    f.title = a.getAttribute("aria-label");
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.className = "vframe";
    a.replaceWith(f);
  });

  function norm(s) { return (s || "").toString().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function esc(s) { return (s || "").toString().replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function dateFr(d) {
    if (!d) return "";
    var p = d.split("-"), day = +p[2];
    return (day === 1 ? "1er" : day) + " " + MONTHS[+p[1] - 1] + " " + p[0];
  }
  function num(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function dur(s) { return s ? Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2) : ""; }

  function card(v) {
    var tags = v.th.map(function (t) { return '<li class="tag tag-' + t + '"><a href="/webtv/?theme=' + t + '">' + esc(L.th[t]) + "</a></li>"; })
      .concat(v.lv.map(function (l) { return '<li class="tag tag-level"><a href="/webtv/?niveau=' + l + '">' + esc(L.lv[l]) + "</a></li>"; })).join("");
    var src = (v.cu ? '<a href="' + esc(v.cu) + '" rel="noopener">' + esc(v.c) + "</a>" : esc(v.c)) + " · " + esc(v.p) +
      (v.o === "terrain" ? " · chaîne d'enseignant" : "");
    var meta = (v.f ? esc(L.f[v.f]) + v.di.map(function (d) { return " · " + esc(L.di[d]); }).join("") + "<br>" : "") +
      "Publiée le " + dateFr(v.d) + (v.r && v.r !== v.d ? ", repérée le " + dateFr(v.r) : "") + (v.vu ? " · " + num(v.vu) + " vues" : "");
    return '<article class="vcard" id="v-' + esc(v.id) + '">' +
      '<a class="vplay" href="' + esc(v.u) + '" data-embed="' + esc(v.e) + '" rel="noopener" aria-label="Lire la vidéo : ' + esc(v.t) + '">' +
      (v.img ? '<img src="' + esc(v.img) + '" alt="" width="320" height="180" loading="lazy">' : '<span class="vnothumb" aria-hidden="true"></span>') +
      '<span class="vplay-icon" aria-hidden="true"></span>' + (v.du ? '<span class="vdur">' + dur(v.du) + "</span>" : "") + "</a>" +
      '<div class="vbody"><ul class="tags">' + tags + "</ul>" +
      '<h3><a href="' + esc(v.u) + '" rel="noopener">' + esc(v.t) + "</a></h3>" +
      '<p class="vsrc">' + src + "</p>" + (v.s ? "<p>" + esc(v.s) + "</p>" : "") +
      '<p class="meta">' + meta + "</p></div></article>";
  }

  function since(days) { return new Date(Date.now() - days * 864e5).toISOString().slice(0, 10); }
  function matches(v) {
    if (state.video) return v.id === state.video;
    for (var f in FIELD) {
      var want = state[f], have = v[FIELD[f]];
      if (want && (Array.isArray(have) ? have.indexOf(want) < 0 : have !== want)) return false;
    }
    var p = state.periode;
    if (p === "30j" && v.d < since(30)) return false;
    if (p === "3m" && v.d < since(91)) return false;
    if (p === "12m" && v.d < since(365)) return false;
    if (/^\d{4}$/.test(p || "") && v.d.slice(0, 4) !== p) return false;
    if (state.q) {
      var hay = v._h || (v._h = norm([v.t, v.s, v.c, v.p, L.f[v.f]].concat(
        v.th.map(function (t) { return L.th[t]; }), v.lv.map(function (l) { return L.lv[l]; }),
        v.di.map(function (d) { return L.di[d]; })).join(" ")));
      var words = norm(state.q).split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function sorted(items) {
    if (state.tri === "repere") return items.slice().sort(function (a, b) { return a.r < b.r ? 1 : a.r > b.r ? -1 : 0; });
    if (state.tri === "vues") return items.slice().sort(function (a, b) { return (b.v30 || 0) - (a.v30 || 0); });
    return items;
  }
  function render() {
    var found = sorted(all.filter(matches));
    list.innerHTML = found.slice(0, shown).map(card).join("");
    empty.hidden = found.length > 0;
    more.hidden = found.length <= shown;
    var active = state.q || state.video || selects.some(function (s) { return s.value && s.dataset.filter !== "tri"; });
    status.textContent = state.video ? "Une vidéo affichée. Effacez les filtres pour revoir toutes les vidéos." :
      found.length + " vidéo" + (found.length > 1 ? "s" : "") + (active ? " sur " + all.length : " retenues") + ".";
    var q = new URLSearchParams();
    Object.keys(state).forEach(function (k) { if (state[k]) q.set(k, state[k]); });
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  }
  function update() { shown = PAGE; render(); }

  fetch("/webtv/videos.json").then(function (r) { return r.json(); }).then(function (data) {
    all = data;
    box.hidden = false;
    var timer;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = input.value.trim(); state.video = ""; update(); }, 150);
    });
    selects.forEach(function (s) { s.addEventListener("change", function () { state[s.dataset.filter] = s.value; state.video = ""; update(); }); });
    document.getElementById("vreset").addEventListener("click", function () {
      Object.keys(state).forEach(function (k) { state[k] = ""; });
      selects.forEach(function (s) { s.value = ""; });
      input.value = "";
      update();
    });
    more.addEventListener("click", function () { shown += PAGE; render(); });
    render();
  });
})();
