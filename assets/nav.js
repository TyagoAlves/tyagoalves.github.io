(() => {
  if (window.__taNavUnifiedLoaded) return;
  window.__taNavUnifiedLoaded = true;

  const AVATAR_URL = "https://avatars.githubusercontent.com/u/111445741?v=4";

  const getRootPrefix = () => {
    const parts = (location.pathname || "/")
      .replace(/\/index\.html$/, "/")
      .split("/")
      .filter(Boolean);
    if (parts.length === 0) return "./";
    return "../".repeat(parts.length);
  };

  const getCurrentTheme = () => {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    try {
      const saved =
        localStorage.getItem("theme") ||
        localStorage.getItem("tyagoalves-theme") ||
        localStorage.getItem("wintools-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  const applyTheme = (mode) => {
    const next = mode === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    if (document.body) {
      document.body.setAttribute("data-theme", next);
      document.body.classList.toggle("dark", next === "dark");
    }
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("theme", next);
      localStorage.setItem("tyagoalves-theme", next);
      localStorage.setItem("wintools-theme", next);
    } catch (_) {}
    const btn = document.getElementById("loja-theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(next === "dark"));
      btn.textContent = next === "dark" ? "Claro" : "Escuro";
    }
  };

  const injectStyle = () => {
    if (document.getElementById("ta-loja-nav-css")) return;
    const style = document.createElement("style");
    style.id = "ta-loja-nav-css";
    style.textContent = `
      #ta-header,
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
        color: #ffffff !important;
        text-decoration: underline !important;
        text-underline-offset: 6px;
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
    (document.head || document.documentElement).appendChild(style);
  };

  const renderNav = () => {
    injectStyle();
    const prefix = getRootPrefix();
    const path = location.pathname || "/";
    let host = document.getElementById("site-navbar");
    if (!host) {
      host = document.createElement("div");
      host.id = "site-navbar";
      document.body.prepend(host);
    }
    host.dataset.sharedNav = "1";
    host.style.display = "block";

    const isLoja = path.includes("/loja");
    const isProjetos = path.includes("/projetos");
    const isGuias = path.includes("/guias");
    const isSobre = path.includes("/sobre");

    const linkAttr = (active) => (active ? ' aria-current="page" class="is-active"' : "");

    host.innerHTML = `
      <header class="ta-site ta-loja-header" id="ta-header-loja" style="display:block !important;visibility:visible !important;opacity:1 !important;">
        <div class="ta-wrap">
          <a class="ta-brand" href="${prefix}">
            <img src="${AVATAR_URL}" alt="Tyago Alves" width="34" height="34" loading="eager">
            <span>Tyago<strong>Alves</strong></span>
          </a>
          <nav class="ta-nav" aria-label="Navegação principal">
            <a href="${prefix}loja/"${linkAttr(isLoja)}>Loja</a>
            <a href="${prefix}projetos/"${linkAttr(isProjetos)}>Projetos</a>
            <a href="${prefix}guias/"${linkAttr(isGuias)}>Guias</a>
            <a href="${prefix}sobre/"${linkAttr(isSobre)}>Sobre</a>
          </nav>
          <div class="ta-actions">
            <a class="ta-cta" href="${prefix}loja/#catalogo">Explorar produtos</a>
            <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro">Escuro</button>
          </div>
        </div>
      </header>
    `;

    const legacy = document.getElementById("ta-header");
    if (legacy) legacy.remove();

    const btn = document.getElementById("loja-theme-toggle");
    if (btn && btn.dataset.bound !== "1") {
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const next = getCurrentTheme() === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    }
    applyTheme(getCurrentTheme());
  };

  
  const FOOTER_CSS = `
    footer.ta-footer { display: none !important; }
    #loja-footer {
      width: 100%;
      background: #14161a !important;
      color: #cbd5e1 !important;
      border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
      margin-top: 56px;
      padding: 40px 20px 28px;
      font-size: 0.92rem;
    }
    #loja-footer .loja-footer-inner {
      max-width: 1120px;
      margin: 0 auto;
    }
    #loja-footer .loja-footer-grid {
      display: grid;
      grid-template-columns: 1.35fr 1fr 1.25fr 1.25fr;
      gap: 32px;
      align-items: start;
    }
    @media (max-width: 860px) {
      #loja-footer .loja-footer-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 540px) {
      #loja-footer .loja-footer-grid { grid-template-columns: 1fr; }
    }
    #loja-footer .loja-footer-logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #f8fafc !important;
      text-decoration: none;
      font-weight: 700;
      font-size: 1.05rem;
      margin-bottom: 10px;
    }
    #loja-footer .loja-footer-logo strong { color: #3b82f6; }
    #loja-footer .ta-avatar {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      object-fit: cover;
      display: block;
    }
    #loja-footer .loja-footer-brand p {
      margin: 0;
      color: #94a3b8;
      line-height: 1.55;
      max-width: 300px;
    }
    #loja-footer strong {
      display: block;
      color: #f8fafc;
      font-size: 0.95rem;
      margin-bottom: 10px;
    }
    #loja-footer .loja-footer-logo strong { display: inline; margin-bottom: 0; }
    #loja-footer ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 8px;
    }
    #loja-footer a {
      color: #cbd5e1;
      text-decoration: none;
    }
    #loja-footer a:hover { color: #60a5fa; }
    #loja-footer .loja-footer-copy {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      color: #94a3b8;
      font-size: 0.85rem;
    }
  `;

  const renderFooter = () => {
    if (!document.getElementById("ta-loja-footer-css")) {
      const st = document.createElement("style");
      st.id = "ta-loja-footer-css";
      st.textContent = FOOTER_CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    const prefix = getRootPrefix();
    let footer = document.getElementById("loja-footer");
    if (!footer) {
      footer = document.createElement("footer");
      footer.id = "loja-footer";
      document.body.appendChild(footer);
    }
    footer.innerHTML = `
      <div class="loja-footer-inner">
        <div class="loja-footer-grid">
          <div class="loja-footer-brand">
            <a class="loja-footer-logo" href="${prefix}">
              <img class="ta-avatar" width="24" height="24" src="${AVATAR_URL}" alt="Foto de perfil de Tyago Alves">
              <span>Tyago<strong>Alves</strong></span>
            </a>
            <p>Blog de tecnologia, guias de Linux e projetos open source — de Brasília para a comunidade dev.</p>
          </div>
          <div>
            <strong>Navegação</strong>
            <ul>
              <li><a href="${prefix}">Início</a></li>
              <li><a href="${prefix}guias/">Blog &amp; Guias</a></li>
              <li><a href="${prefix}projetos/">Projetos</a></li>
              <li><a href="${prefix}sobre/">Sobre</a></li>
              <li><a href="${prefix}contato/">Contato</a></li>
              <li><a href="${prefix}loja/">Loja</a></li>
            </ul>
          </div>
          <div>
            <strong>Projetos em Destaque</strong>
            <ul>
              <li><a href="${prefix}wintools/">WinTools</a></li>
              <li><a href="${prefix}projetos/antigravity-no-linux/">Antigravity no Linux</a></li>
              <li><a href="${prefix}projetos/monitores-no-linux/">Monitores sem EDID</a></li>
              <li><a href="${prefix}projetos/opencode-lite/">OpenCode Lite</a></li>
              <li><a href="${prefix}projetos/anonimizador-local-presidio-js/">Anonimizador Local</a></li>
              <li><a href="${prefix}projetos/">Ver todos os projetos →</a></li>
            </ul>
          </div>
          <div>
            <strong>Contato</strong>
            <ul>
              <li><a href="https://github.com/TyagoAlves" target="_blank" rel="noopener">GitHub (@TyagoAlves)</a></li>
              <li><a href="https://www.linkedin.com/in/tyago-alves-de-souza-26ba83180" target="_blank" rel="noopener">LinkedIn</a></li>
              <li><a href="mailto:tyagoalvesds@outlook.com.br">tyagoalvesds@outlook.com.br</a></li>
            </ul>
          </div>
        </div>
        <div class="loja-footer-copy">
          <span>© 2026 Tyago Alves · Projetos Open Source</span>
          <span>·</span>
          <a href="https://tyagoalves.github.io">tyagoalves.github.io</a>
        </div>
      </div>
    `;
    document.querySelectorAll("footer.ta-footer").forEach((el) => el.remove());
  };

  renderFooter();
  window.__taRenderNav = () => { renderNav(); renderFooter(); };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderNav, { once: true });
  } else {
    renderNav();
  }
  window.addEventListener("load", renderNav, { once: true });
})();
