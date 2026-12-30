window.__taChromeConfig = Object.freeze({
  avatarUrl: "https://avatars.githubusercontent.com/u/111445741?v=4",
  brandHtml: "Tyago<strong>Alves</strong>",
  tagline: "Blog de tecnologia, guias de Linux e projetos open source — de Brasília para a comunidade dev.",
  copyright: "© 2026 Tyago Alves · Projetos Open Source",
  siteLabel: "tyagoalves.github.io",
  siteUrl: "https://tyagoalves.github.io",
  header: {
    bg: "#111317",
    color: "#f4f6f8",
    borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
    maxWidth: "1200px",
    minHeight: "58px",
    padding: "10px 20px",
    gap: "24px",
    navGap: "18px",
    actionsGap: "10px",
    ctaLabel: "Explorar produtos",
    ctaHref: "loja/#catalogo"
  },
  footer: {
    bg: "#14161a",
    color: "#cbd5e1",
    borderTop: "1px solid rgba(255, 255, 255, 0.08)",
    marginTop: "56px",
    padding: "40px 20px 28px",
    maxWidth: "1120px",
    gridTemplate: "1.35fr 1fr 1.25fr 1.25fr",
    gridGap: "32px"
  }
});

(() => {
  if (window.__taChromeLoaded) return;
  window.__taChromeLoaded = true;

  const CFG = window.__taChromeConfig;

  const getRootPrefix = () => {
    const parts = (location.pathname || "/")
      .replace(/\/index\.html$/, "/")
      .split("/")
      .filter(Boolean);
    return parts.length === 0 ? "./" : "../".repeat(parts.length);
  };

  const getTheme = () => {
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
    document.documentElement.classList.toggle("dark", next === "dark");
    if (document.body) {
      document.body.setAttribute("data-theme", next);
      document.body.classList.toggle("dark", next === "dark");
    }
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

  const injectStyles = () => {
    const h = CFG.header;
    const f = CFG.footer;
    let st = document.getElementById("ta-chrome-css");
    if (!st) {
      st = document.createElement("style");
      st.id = "ta-chrome-css";
      (document.head || document.documentElement).appendChild(st);
    }
    st.textContent = `
      #ta-header,
      footer.ta-footer,
      body > header:not(#ta-header-loja),
      .wrap > header:not(#ta-header-loja),
      .site-header:not(#ta-header-loja) { display: none !important; }

      #site-navbar { display: block !important; width: 100% !important; margin: 0 !important; padding: 0 !important; }
      #ta-header-loja, #ta-header-loja * { box-sizing: border-box; }
      #ta-header-loja {
        width: 100% !important;
        background: ${h.bg} !important;
        color: ${h.color} !important;
        border-bottom: ${h.borderBottom} !important;
        position: sticky;
        top: 0;
        z-index: 9999;
        margin: 0 !important;
      }
      #ta-header-loja .ta-wrap {
        max-width: ${h.maxWidth};
        min-height: ${h.minHeight};
        margin: 0 auto;
        padding: ${h.padding};
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: ${h.gap};
      }
      #ta-header-loja .ta-brand {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: ${h.color} !important;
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
        gap: ${h.navGap};
        margin-left: auto;
        flex-wrap: wrap;
      }
      #ta-header-loja .ta-nav a {
        color: ${h.color} !important;
        text-decoration: none !important;
        font-weight: 500;
        font-size: 0.95rem;
        line-height: 1.2;
      }
      #ta-header-loja .ta-nav a[aria-current="page"] {
        color: #ffffff !important;
        text-decoration: underline !important;
        text-underline-offset: 6px;
      }
      #ta-header-loja .ta-actions {
        display: inline-flex;
        align-items: center;
        gap: ${h.actionsGap};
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
        color: ${h.color};
        font-size: 0.875rem;
        line-height: 1.1;
        cursor: pointer;
      }

      #loja-footer, #loja-footer * { box-sizing: border-box; }
      #loja-footer {
        width: 100% !important;
        background: ${f.bg} !important;
        color: ${f.color} !important;
        border-top: ${f.borderTop} !important;
        margin-top: ${f.marginTop};
        padding: ${f.padding};
        font-size: 0.92rem;
      }
      #loja-footer .loja-footer-inner {
        max-width: ${f.maxWidth};
        margin: 0 auto;
      }
      #loja-footer .loja-footer-grid {
        display: grid;
        grid-template-columns: ${f.gridTemplate};
        gap: ${f.gridGap};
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
      #loja-footer a { color: #cbd5e1; text-decoration: none; }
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
  };

  let rendering = false;
  const renderAll = () => {
    if (rendering) return;
    rendering = true;
    try {
      injectStyles();
      const prefix = getRootPrefix();
      const path = location.pathname || "/";

      let host = document.getElementById("site-navbar");
      if (!host && document.body) {
        host = document.createElement("div");
        host.id = "site-navbar";
        document.body.prepend(host);
      }
      if (host) {
        host.dataset.sharedNav = "1";
        const cur = (seg) => (path.includes(seg) ? ' aria-current="page" class="is-active"' : "");
        const nextHeader = `
          <header class="ta-site ta-loja-header" id="ta-header-loja">
            <div class="ta-wrap">
              <a class="ta-brand" href="${prefix}">
                <img src="${CFG.avatarUrl}" alt="Tyago Alves" width="34" height="34" loading="eager">
                <span>${CFG.brandHtml}</span>
              </a>
              <nav class="ta-nav" aria-label="Navegação principal">
                <a href="${prefix}loja/"${cur("/loja")}>Loja</a>
                <a href="${prefix}projetos/"${cur("/projetos")}>Projetos</a>
                <a href="${prefix}guias/"${cur("/guias")}>Guias</a>
                <a href="${prefix}sobre/"${cur("/sobre")}>Sobre</a>
              </nav>
              <div class="ta-actions">
                <a class="ta-cta" href="${prefix}${CFG.header.ctaHref}">${CFG.header.ctaLabel}</a>
                <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro">Escuro</button>
              </div>
            </div>
          </header>
        `;
        if (!host.querySelector("#ta-header-loja")) host.innerHTML = nextHeader;
      }

      let footer = document.getElementById("loja-footer");
      if (!footer && document.body) {
        footer = document.createElement("footer");
        footer.id = "loja-footer";
        document.body.appendChild(footer);
      }
      if (footer) {
        footer.innerHTML = `
          <div class="loja-footer-inner">
            <div class="loja-footer-grid">
              <div class="loja-footer-brand">
                <a class="loja-footer-logo" href="${prefix}">
                  <img class="ta-avatar" width="24" height="24" src="${CFG.avatarUrl}" alt="Foto de perfil de Tyago Alves">
                  <span>${CFG.brandHtml}</span>
                </a>
                <p>${CFG.tagline}</p>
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
              <span>${CFG.copyright}</span>
              <span>·</span>
              <a href="${CFG.siteUrl}">${CFG.siteLabel}</a>
            </div>
          </div>
        `;
      }

      document.getElementById("ta-header")?.remove();
      document.querySelectorAll("footer.ta-footer").forEach((el) => el.remove());

      const btn = document.getElementById("loja-theme-toggle");
      if (btn && btn.dataset.bound !== "1") {
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => applyTheme(getTheme() === "dark" ? "light" : "dark"));
      }
      applyTheme(getTheme());
    } finally {
      rendering = false;
    }
  };

  window.__taRenderNav = renderAll;
  renderAll();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderAll, { once: true });
  }
  window.addEventListener("load", renderAll, { once: true });
})();
