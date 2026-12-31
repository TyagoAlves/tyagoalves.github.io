/* Native client-side i18n (PT-BR / EN) — zero external services, instant switch */
(function () {
  var LANG_KEY = "ta-lang";
  var SUPPORTED = { "pt-BR": true, "en": true };
  var cache = {};

  function detectLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === "en") return "en";
      if (saved === "pt" || saved === "pt-BR") return "pt-BR";
    } catch (_) {}
    var nav = (navigator.language || navigator.userLanguage || "pt-BR").toLowerCase();
    return nav.indexOf("pt") === 0 ? "pt-BR" : "en";
  }

  function setText(sel, val) {
    if (!val) return;
    var el = document.querySelector(sel);
    if (el) el.textContent = val;
  }

  function setTitleWithDot(sel, val) {
    if (!val) return;
    var el = document.querySelector(sel);
    if (el) el.innerHTML = val + '<span class="dot">.</span>';
  }

  function applyDict(lang, dict) {
    if (!dict) return;
    document.documentElement.lang = lang;

    // Header nav links
    var navMap = {
      "/loja/": "nav.loja",
      "/projetos/": "nav.projetos",
      "/guias/": "nav.guias",
      "/videos/": "nav.videos",
      "/sobre/": "nav.sobre",
      "/contato/": "nav.contato"
    };
    document.querySelectorAll("#ta-header-loja .ta-nav a[href]").forEach(function (a) {
      var k = navMap[a.getAttribute("href")];
      if (k && dict[k]) a.textContent = dict[k];
    });
    document.querySelectorAll("#ta-header-loja .ta-cta").forEach(function (a) {
      if (dict["nav.cta"]) a.textContent = dict["nav.cta"];
    });

    // Any element explicitly tagged with data-i18n
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });

    // Home sections
    setTitleWithDot("#recrutadores-titulo", dict["recrutadores.title"]);
    setText("#recrutadores .sec-sub", dict["recrutadores.sub"]);
    setText("#recrutadores .sec-head a", dict["recrutadores.more"]);

    setText("#loja-destaque .loja-spot-eyebrow", dict["loja.spot.eyebrow"]);
    setText("#loja-destaque-titulo", dict["loja.spot.title"]);
    setText("#loja-destaque .loja-spot-copy > p", dict["loja.spot.desc"]);
    setText("#loja-destaque .loja-spot-actions a.blue", dict["loja.spot.cta"]);
    setText("#loja-destaque .loja-spot-actions a.loja-spot-secondary", dict["loja.spot.quote"]);

    setTitleWithDot("#sobre .sec-head h2", dict["sobre.title"]);
    setText("#sobre .sec-head a", dict["sobre.more"]);

    setTitleWithDot("#projetos-recentes .sec-head h2", dict["recentes.title"]);
    setText("#projetos-recentes .sec-head a", dict["recentes.more"]);
    setText("#projetos-recentes .sec-sub", dict["recentes.sub"]);

    // Footer
    setText("#loja-footer .loja-footer-brand p", dict["footer.tagline"]);
    var copySpan = document.querySelector("#loja-footer .loja-footer-copy > span:first-child");
    if (copySpan && dict["footer.copy"]) copySpan.textContent = dict["footer.copy"];

    // Subpages (/sobre/ & /contato/)
    var path = location.pathname || "/";
    if (path.indexOf("/sobre") === 0) {
      setText(".page-hero h1", dict["sobre.page.title"]);
      setText(".page-hero .lead", dict["sobre.page.lead"]);
    } else if (path.indexOf("/contato") === 0) {
      setText(".page-hero h1", dict["contato.page.title"]);
      setText(".page-hero .lead", dict["contato.page.lead"]);
      setText(".page-hero .btn.blue", dict["contato.page.quote"]);
      setText(".page-hero .btn.ghost", dict["contato.page.email"]);
    }

    // Update header toggle label
    var langBtn = document.getElementById("ta-lang-toggle");
    if (langBtn) {
      var lbl = langBtn.querySelector("span:last-child");
      if (lbl) lbl.textContent = lang === "en" ? "EN" : "PT-BR";
      langBtn.setAttribute("data-lang", lang);
    }
  }

  function loadAndApply(lang) {
    var target = SUPPORTED[lang] ? lang : "pt-BR";
    if (cache[target]) {
      applyDict(target, cache[target]);
      return;
    }
    fetch("/assets/locales/" + target + ".json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (dict) {
        if (dict) {
          cache[target] = dict;
          applyDict(target, dict);
        }
      })
      .catch(function () {});
  }

  window.__taSetLang = function (lang) {
    var next = lang === "en" ? "en" : "pt-BR";
    try { localStorage.setItem(LANG_KEY, next); } catch (_) {}
    loadAndApply(next);
    try {
      window.dispatchEvent(new CustomEvent("ta:langchange", { detail: { lang: next } }));
    } catch (_) {}
  };

  window.__taGetLang = detectLang;

  function init() {
    loadAndApply(detectLang());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
