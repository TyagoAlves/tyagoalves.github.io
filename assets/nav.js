(() => {
  const resolvePrefix = () => {
    const sc = document.currentScript || document.querySelector('script[src*="assets/nav.js"]');
    if (sc) {
      const src = sc.getAttribute("src") || "";
      const i = src.indexOf("assets/nav.js");
      if (i >= 0) return src.slice(0, i) || "./";
    }
    const p = window.location.pathname || "/";
    const parts = p.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    const depth = Math.max(0, parts.length - (p.endsWith(".html") ? 1 : 0));
    return depth === 0 ? "./" : "../".repeat(depth);
  };

  const prefix = resolvePrefix();
  const path = window.location.pathname || "/";

  const getTheme = () => {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    try {
      const s = localStorage.getItem("ta-theme") || localStorage.getItem("theme");
      if (s === "dark" || s === "light") return s;
    } catch (_) {}
    return "light";
  };

  const applyTheme = (mode) => {
    const next = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    if (document.body) document.body.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("ta-theme", next);
      localStorage.setItem("theme", next);
    } catch (_) {}
    const btn = document.getElementById("loja-theme-toggle");
    if (btn) btn.textContent = next === "dark" ? "Claro" : "Escuro";
  };

  const injectStyle = () => {
    let st = document.getElementById("ta-loja-nav-css");
    if (!st) {
      st = document.createElement("style");
      st.id = "ta-loja-nav-css";
      (document.head || document.documentElement).appendChild(st);
    }
    st.textContent = `
      body > header:not(#ta-header-loja),
      .wrap > header:not(#ta-header-loja),
      .site-header:not(#ta-header-loja),
      header.navbar:not(#ta-header-loja),
      nav.top-nav:not(.ta-nav) { display: none !important; }
      #site-navbar, #site-navbar[data-shared-nav] {
        display: block !important;
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      #ta-header-loja, #ta-header-loja * { box-sizing: border-box; }
      #ta-header-loja {
        width: 100% !important;
        background: #111317 !important;
        color: #f4f6f8 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        position: sticky;
        top: 0;
        z-index: 9999;
        margin: 0 !important;
      }
      #ta-header-loja .ta-wrap {
        max-width: 1200px;
        min-height: 58px;
        margin: 0 auto;
        padding: 10px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
      }
      #ta-header-loja .ta-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: #f4f6f8 !important;
        text-decoration: none !important;
        white-space: nowrap;
        font-size: 1rem;
        line-height: 1;
      }
      #ta-header-loja .ta-brand img {
        width: 34px;
        height: 34px;
        border-radius: 999px;
        object-fit: cover;
        display: block;
      }
      #ta-header-loja .ta-nav {
        display: flex;
        align-items: center;
        gap: 18px;
        margin-left: auto;
        flex-wrap: wrap;
      }
      #ta-header-loja .ta-nav a {
        color: #f4f6f8 !important;
        text-decoration: none !important;
        font-weight: 500;
        font-size: 0.95rem;
        line-height: 1.2;
      }
      #ta-header-loja .ta-nav a[aria-current="page"] { color: #ffffff !important; text-decoration: underline !important; text-underline-offset: 6px; }
      #ta-header-loja .ta-actions {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        white-space: nowrap;
      }
      #ta-header-loja .ta-cta {
        display: inline-flex;
        align-items: center;
        padding: 8px 16px;
        border-radius: 999px;
        background: #2568ef !important;
        color: #ffffff !important;
        text-decoration: none !important;
        font-weight: 600;
        font-size: 0.875rem;
        line-height: 1.1;
      }
      #ta-header-loja #loja-theme-toggle {
        display: inline-flex;
        align-items: center;
        padding: 7px 14px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.08);
        color: #f4f6f8;
        font-size: 0.875rem;
        line-height: 1.1;
        cursor: pointer;
      }
    `;
  };

  let rendering = false;
  const render = () => {
    if (rendering) return;
    rendering = true;
    try {
      injectStyle();
      let host = document.getElementById("site-navbar");
      if (!host) {
        host = document.createElement("div");
        host.id = "site-navbar";
        if (document.body) document.body.prepend(host);
      }
      if (!host) return;
      host.setAttribute("data-shared-nav", "1");

      const cur = (name) => (path.includes(name) ? ' aria-current="page"' : "");
      const html = `
        <header class="ta-site ta-loja-header" id="ta-header-loja">
          <div class="ta-wrap">
            <a class="ta-brand" href="${prefix}">
              <img src="https://avatars.githubusercontent.com/u/111445741?v=4" alt="Tyago Alves" width="34" height="34" loading="eager">
              <span>Tyago<strong>Alves</strong></span>
            </a>
            <nav class="ta-nav" aria-label="Navegação principal">
              <a href="${prefix}loja/"${cur("/loja")}>Loja</a>
              <a href="${prefix}projetos/"${cur("/projetos")}>Projetos</a>
              <a href="${prefix}guias/"${cur("/guias")}>Guias</a>
              <a href="${prefix}sobre/"${cur("/sobre")}>Sobre</a>
            </nav>
            <div class="ta-actions">
              <a class="ta-cta" href="${prefix}loja/#catalogo">Explorar produtos</a>
              <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro">Escuro</button>
            </div>
          </div>
        </header>
      `;
      if (!host.querySelector("#ta-header-loja")) {
        host.innerHTML = html;
      }
      const btn = document.getElementById("loja-theme-toggle");
      if (btn) btn.onclick = () => applyTheme(getTheme() === "dark" ? "light" : "dark");
      applyTheme(getTheme());
    } finally {
      rendering = false;
    }
  };

  window.__taRenderNav = render;
  render();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  }
  window.addEventListener("load", render, { once: true });

  const host = document.getElementById("site-navbar");
  if (host && !window.__taNavObserverInstalled) {
    window.__taNavObserverInstalled = true;
    new MutationObserver(() => {
      if (!rendering && !host.querySelector("#ta-header-loja")) render();
    }).observe(host, { childList: true });
  }
})();
