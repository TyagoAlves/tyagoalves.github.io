/* Componente único de menu + tema claro/escuro sincronizado — TyagoAlves */
(function () {
  var SITE_ORIGIN = "https://tyagoalves.github.io/";
  var scriptEl = document.currentScript;
  var isHome = scriptEl && scriptEl.getAttribute("data-home") === "true";
  var baseUrl = (scriptEl && scriptEl.getAttribute("data-base")) || SITE_ORIGIN;
  if (baseUrl && baseUrl.charAt(baseUrl.length - 1) !== "/") {
    baseUrl += "/";
  }
  var activeNav = (scriptEl && scriptEl.getAttribute("data-active")) || "";
  var logoHref = isHome ? "#" : baseUrl;

  var links = isHome ? [
    { id: "inicio", label: "Início", href: "#" },
    { id: "guias", label: "Blog &amp; Guias", href: "#guias" },
    { id: "projetos", label: "Projetos", href: "#projetos" },
    { id: "sobre", label: "Sobre", href: "#sobre" },
    { id: "contato", label: "Contato", href: "#contato" }
  ] : [
    { id: "inicio", label: "Início", href: baseUrl },
    { id: "guias", label: "Blog &amp; Guias", href: baseUrl + "#guias" },
    { id: "projetos", label: "Projetos", href: baseUrl + "#projetos" },
    { id: "sobre", label: "Sobre", href: baseUrl + "#sobre" },
    { id: "contato", label: "Contato", href: baseUrl + "#contato" }
  ];

  var navHtml = links.map(function (item) {
    var currentAttr = item.id === activeNav ? ' aria-current="page"' : "";
    return '<a href="' + item.href + '"' + currentAttr + ">" + item.label + "</a>";
  }).join("");

  var headerHtml =
    '<header class="ta-site" id="site-header">' +
      '<div class="ta-wrap">' +
        '<a class="ta-logo" href="' + logoHref + '">' +
          '<img class="ta-avatar" src="https://avatars.githubusercontent.com/u/111445741?v=4" alt="Foto de perfil de Tyago Alves">' +
          '<span>' +
            '<span class="ta-word">Tyago<b>Alves</b></span>' +
            '<span class="ta-tagline">projetos, Linux e tecnologia</span>' +
          '</span>' +
        '</a>' +
        '<nav class="ta-nav" id="ta-main-nav" aria-label="Navegação principal">' +
          navHtml +
        '</nav>' +
        '<div class="ta-tools">' +
          '<button type="button" class="ta-theme-btn" id="ta-theme-toggle" aria-label="Alternar tema claro e escuro" title="Alternar tema claro/escuro">' +
            '<svg id="ta-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>' +
            '<svg id="ta-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>' +
            '<span class="ta-theme-label" id="ta-theme-label">Claro</span>' +
          '</button>' +
          '<button type="button" class="ta-menu-btn" id="ta-menu-toggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="ta-main-nav">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</header>';

  var mount = document.getElementById("site-navbar");
  if (mount) {
    mount.innerHTML = headerHtml;
  } else if (document.body) {
    document.body.insertAdjacentHTML("afterbegin", headerHtml);
  }

  var root = document.documentElement;
  var header = document.getElementById("site-header");
  var themeBtn = document.getElementById("ta-theme-toggle");
  var sun = document.getElementById("ta-icon-sun");
  var moon = document.getElementById("ta-icon-moon");
  var label = document.getElementById("ta-theme-label");
  var menuBtn = document.getElementById("ta-menu-toggle");
  var mainNav = document.getElementById("ta-main-nav");

  function applyTheme(theme) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", theme);
    if (sun) sun.style.display = isDark ? "block" : "none";
    if (moon) moon.style.display = isDark ? "none" : "block";
    if (label) label.textContent = isDark ? "Claro" : "Escuro";
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeBtn.setAttribute("title", isDark ? "Mudar para tema claro" : "Mudar para tema escuro");
    }
  }

  var initial = root.getAttribute("data-theme") === "light" ? "light" : "dark";
  applyTheme(initial);

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("tyagoalves-theme", next);
        localStorage.setItem("wintools-theme", next);
      } catch (e) {}
    });
  }

  if (menuBtn && mainNav) {
    function setMenu(open) {
      mainNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    }
    menuBtn.addEventListener("click", function () {
      setMenu(!mainNav.classList.contains("open"));
    });
    mainNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") setMenu(false);
    });
  }

  if (header) {
    function onScroll() {
      header.classList.toggle("scrolled", window.scrollY > 12);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
