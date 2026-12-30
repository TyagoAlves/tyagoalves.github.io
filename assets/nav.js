(() => {
  const path = window.location.pathname || "/";
  const clean = path.replace(/^\/+|\/+$/g, "");
  const parts = clean ? clean.split("/") : [];
  const depth = Math.max(0, parts.length - (path.endsWith(".html") ? 1 : 0));
  const prefix = depth === 0 ? "./" : "../".repeat(depth);

  const getTheme = () => {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    try {
      const saved = localStorage.getItem("ta-theme") || localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return "light";
  };

  const applyTheme = (mode) => {
    const next = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.body && document.body.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("ta-theme", next);
      localStorage.setItem("theme", next);
    } catch (_) {}
    const btn = document.getElementById("loja-theme-toggle");
    if (btn) btn.textContent = next === "dark" ? "Claro" : "Escuro";
  };

  const injectStyle = () => {
    if (document.getElementById("ta-loja-nav-css")) return;
    const st = document.createElement("style");
    st.id = "ta-loja-nav-css";
    st.textContent = `
      body > header:not(#ta-header-loja),
      .wrap > header:not(#ta-header-loja),
      .site-header:not(#ta-header-loja) { display: none !important; }
      #site-navbar { display: block !important; width: 100% !important; }
      #ta-header-loja {
        width: 100%;
        background: #111317 !important;
        color: #f4f6f8 !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        position: sticky;
        top: 0;
        z-index: 999;
      }
      #ta-header-loja .ta-wrap {
        max-width: 1200px;
        margin: 0 auto;
        padding: 12px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
      }
      #ta-header-loja .ta-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: #f4f6f8 !important;
        text-decoration: none;
        white-space: nowrap;
        font-size: 1rem;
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
        text-decoration: none;
        font-weight: 500;
        font-size: 0.95rem;
      }
      #ta-header-loja .ta-nav a[aria-current="page"] {
        color: #60a5fa !important;
      }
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
        text-decoration: none;
        font-weight: 600;
        font-size: 0.875rem;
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
        cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  };

  const render = () => {
    injectStyle();
    let host = document.getElementById("site-navbar");
    if (!host) {
      host = document.createElement("div");
      host.id = "site-navbar";
      document.body.prepend(host);
    }
    host.setAttribute("data-shared-nav", "1");

    const isLoja = path.includes("/loja");
    const isProjetos = path.includes("/projetos");
    const isGuias = path.includes("/guias");
    const isSobre = path.includes("/sobre");

    host.innerHTML = `
      <header class="ta-site ta-loja-header" id="ta-header-loja">
        <div class="ta-wrap">
          <a class="ta-brand" href="${prefix}">
            <img src="https://avatars.githubusercontent.com/u/111445741?v=4" alt="Tyago Alves" width="34" height="34" loading="eager">
            <span>Tyago<strong>Alves</strong></span>
          </a>
          <nav class="ta-nav" aria-label="Navegação principal">
            <a href="${prefix}loja/" ${isLoja ? 'aria-current="page"' : ""}>Loja</a>
            <a href="${prefix}projetos/" ${isProjetos ? 'aria-current="page"' : ""}>Projetos</a>
            <a href="${prefix}guias/" ${isGuias ? 'aria-current="page"' : ""}>Guias</a>
            <a href="${prefix}sobre/" ${isSobre ? 'aria-current="page"' : ""}>Sobre</a>
          </nav>
          <div class="ta-actions">
            <a class="ta-cta" href="${prefix}loja/#catalogo">Explorar produtos</a>
            <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro">Escuro</button>
          </div>
        </div>
      </header>
    `;

    const btn = document.getElementById("loja-theme-toggle");
    if (btn) {
      btn.onclick = () => applyTheme(getTheme() === "dark" ? "light" : "dark");
    }
    applyTheme(getTheme());
  };

  window.__taRenderNav = render;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  } else {
    render();
  }
  window.addEventListener("load", render, { once: true });
})();
