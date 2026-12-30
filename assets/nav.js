window.TA_CHROME = Object.freeze({
  avatarUrl: "https://avatars.githubusercontent.com/u/111445741?v=4",
  brandHtml: "Tyago<strong>Alves</strong>",
  cta: { label: "Explorar produtos", href: "loja/#catalogo" },
  nav: [
    { label: "Loja", href: "loja/", match: "/loja" },
    { label: "Projetos", href: "projetos/", match: "/projetos" },
    { label: "Guias", href: "guias/", match: "/guias" },
    { label: "Sobre", href: "sobre/", match: "/sobre" }
  ],
  footer: {
    tagline: "Blog de tecnologia, guias de Linux e projetos open source — de Brasília para a comunidade dev.",
    columns: [
      {
        title: "Navegação",
        links: [
          { label: "Início", href: "" },
          { label: "Blog & Guias", href: "guias/" },
          { label: "Projetos", href: "projetos/" },
          { label: "Sobre", href: "sobre/" },
          { label: "Contato", href: "contato/" },
          { label: "Loja", href: "loja/" }
        ]
      },
      {
        title: "Projetos em Destaque",
        links: [
          { label: "WinTools", href: "wintools/" },
          { label: "Antigravity no Linux", href: "projetos/antigravity-no-linux/" },
          { label: "Monitores sem EDID", href: "projetos/monitores-no-linux/" },
          { label: "OpenCode Lite", href: "projetos/opencode-lite/" },
          { label: "Anonimizador Local", href: "projetos/anonimizador-local-presidio-js/" },
          { label: "Ver todos os projetos →", href: "projetos/" }
        ]
      },
      {
        title: "Contato",
        links: [
          { label: "GitHub (@TyagoAlves)", href: "https://github.com/TyagoAlves", external: true },
          { label: "LinkedIn", href: "https://www.linkedin.com/in/tyago-alves-de-souza-26ba83180", external: true },
          { label: "tyagoalvesds@outlook.com.br", href: "mailto:tyagoalvesds@outlook.com.br", external: true }
        ]
      }
    ],
    copyright: "© 2026 Tyago Alves · Projetos Open Source",
    siteLabel: "tyagoalves.github.io",
    siteUrl: "https://tyagoalves.github.io"
  }
});

(() => {
  if (window.__taChromeMounted) return;
  window.__taChromeMounted = true;

  const CFG = window.TA_CHROME;
  const parts = (location.pathname || "/").replace(/\/index\.html$/, "/").split("/").filter(Boolean);
  const prefix = parts.length === 0 ? "./" : "../".repeat(parts.length);

  const ensureCss = () => {
    if (document.querySelector('link[data-ta-chrome="1"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = prefix + "assets/chrome.css";
    link.dataset.taChrome = "1";
    (document.head || document.documentElement).appendChild(link);
  };

  const getTheme = () => {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    try {
      const saved = localStorage.getItem("theme") || localStorage.getItem("tyagoalves-theme") || localStorage.getItem("wintools-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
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

  const render = () => {
    ensureCss();
    const path = location.pathname || "/";

    let navHost = document.getElementById("site-navbar");
    if (!navHost && document.body) {
      navHost = document.createElement("div");
      navHost.id = "site-navbar";
      document.body.prepend(navHost);
    }
    if (navHost) {
      navHost.dataset.sharedNav = "1";
      const navHtml = CFG.nav.map((item) => {
        const active = path.includes(item.match) ? ' aria-current="page" class="is-active"' : "";
        return `<a href="${prefix}${item.href}"${active}>${item.label}</a>`;
      }).join("");
      navHost.innerHTML = `
        <header class="ta-site ta-loja-header" id="ta-header-loja">
          <div class="ta-wrap">
            <a class="ta-brand" href="${prefix}">
              <img src="${CFG.avatarUrl}" alt="Tyago Alves" width="34" height="34" loading="eager">
              <span>${CFG.brandHtml}</span>
            </a>
            <nav class="ta-nav" aria-label="Navegação principal">${navHtml}</nav>
            <div class="ta-actions">
              <a class="ta-cta" href="${prefix}${CFG.cta.href}">${CFG.cta.label}</a>
              <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro">Escuro</button>
            </div>
          </div>
        </header>
      `;
    }

    let footer = document.getElementById("loja-footer");
    if (!footer && document.body) {
      footer = document.createElement("footer");
      footer.id = "loja-footer";
      document.body.appendChild(footer);
    }
    if (footer) {
      const colsHtml = CFG.footer.columns.map((col) => {
        const lis = col.links.map((l) => {
          const href = l.external ? l.href : prefix + l.href;
          const extra = l.external && l.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
          return `<li><a href="${href}"${extra}>${l.label}</a></li>`;
        }).join("");
        return `<div><strong>${col.title}</strong><ul>${lis}</ul></div>`;
      }).join("");

      footer.innerHTML = `
        <div class="loja-footer-inner">
          <div class="loja-footer-grid">
            <div class="loja-footer-brand">
              <a class="loja-footer-logo" href="${prefix}">
                <img class="ta-avatar" width="24" height="24" src="${CFG.avatarUrl}" alt="Foto de perfil de Tyago Alves">
                <span>${CFG.brandHtml}</span>
              </a>
              <p>${CFG.footer.tagline}</p>
            </div>
            ${colsHtml}
          </div>
          <div class="loja-footer-copy">
            <span>${CFG.footer.copyright}</span>
            <span>·</span>
            <a href="${CFG.footer.siteUrl}">${CFG.footer.siteLabel}</a>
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
  };

  window.__taRenderNav = render;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  } else {
    render();
  }
  window.addEventListener("load", render, { once: true });
})();
