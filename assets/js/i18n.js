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

  function applyDict(lang, dict) {
    if (!dict) return;
    document.documentElement.lang = lang;

    // Nav links by href pattern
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

    // Home section titles (non-destructive fallback when data-i18n isn't present)
    var recTitle = document.getElementById("recrutadores-titulo");
    if (recTitle && dict["recrutadores.title"]) {
      recTitle.innerHTML = dict["recrutadores.title"] + '<span class="dot">.</span>';
    }
    var recSub = document.querySelector("#recrutadores .sec-sub");
    if (recSub && dict["recrutadores.sub"]) recSub.textContent = dict["recrutadores.sub"];
    var recMore = document.querySelector("#recrutadores .sec-head a");
    if (recMore && dict["recrutadores.more"]) recMore.textContent = dict["recrutadores.more"];

    var lojaEye = document.querySelector("#loja-destaque .loja-spot-eyebrow");
    if (lojaEye && dict["loja.spot.eyebrow"]) lojaEye.textContent = dict["loja.spot.eyebrow"];
    var lojaTitle = document.getElementById("loja-destaque-titulo");
    if (lojaTitle && dict["loja.spot.title"]) lojaTitle.textContent = dict["loja.spot.title"];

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
