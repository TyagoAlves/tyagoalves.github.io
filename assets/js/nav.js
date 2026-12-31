window.TA_CHROME = Object.freeze({
  avatarUrl: "https://avatars.githubusercontent.com/u/111445741?v=4",
  brandHtml: "Tyago<strong>Alves</strong>",
  homeHref: "/",
  cta: { label: "Explorar produtos", href: "/loja/#catalogo" },
  nav: [
    { label: "Loja", href: "/loja/", match: "/loja" },
    { label: "Projetos", href: "/projetos/", match: "/projetos" },
    { label: "Guias", href: "/guias/", match: "/guias" },
    { label: "Vídeos", href: "/videos/", match: "/videos" },
    { label: "Sobre", href: "/sobre/", match: "/sobre" },
    { label: "Contato", href: "/contato/", match: "/contato" }
  ],
  footer: {
    tagline: "Blog de tecnologia, guias de Linux e projetos open source — de Brasília para a comunidade dev.",
    columns: [
      {
        title: "Navegação",
        links: [
          { label: "Início", href: "/" },
          { label: "Blog & Guias", href: "/guias/" },
          { label: "Projetos", href: "/projetos/" },
          { label: "Vídeos", href: "/videos/" },
          { label: "Sobre", href: "/sobre/" },
          { label: "Contato", href: "/contato/" },
          { label: "Loja", href: "/loja/" }
        ]
      },
      {
        title: "Projetos em Destaque",
        links: [
          { label: "WinTools", href: "/wintools/" },
          { label: "Antigravity no Linux", href: "/projetos/antigravity-no-linux/" },
          { label: "Monitores sem EDID", href: "/projetos/monitores-no-linux/" },
          { label: "OpenCode Lite", href: "/projetos/opencode-lite/" },
          { label: "Anonimizador Local", href: "/projetos/anonimizador-local-presidio-js/" },
          { label: "Ver todos os projetos →", href: "/projetos/" }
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
  const THEME_KEYS = ["tyagoalves-theme", "theme", "wintools-theme"];
  let isApplyingTheme = false;

  const ensureCss = () => {
    if (document.querySelector('link[data-ta-chrome="1"], link[href*="assets/css/chrome.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/assets/css/chrome.css";
    link.dataset.taChrome = "1";
    (document.head || document.documentElement).appendChild(link);
  };

  const getStoredTheme = () => {
    try {
      const saved =
        localStorage.getItem("tyagoalves-theme") ||
        localStorage.getItem("theme") ||
        localStorage.getItem("wintools-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return null;
  };

  const getTheme = () => {
    const saved = getStoredTheme();
    if (saved) return saved;
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  const syncThemeMedia = (forcedTheme) => {
    const mode =
      forcedTheme === "light" || forcedTheme === "dark"
        ? forcedTheme
        : document.documentElement.getAttribute("data-theme") === "light"
          ? "light"
          : "dark";
    const isDark = mode === "dark";

    document.querySelectorAll("img[data-src-light][data-src-dark]").forEach((img) => {
      const target = isDark ? img.getAttribute("data-src-dark") : img.getAttribute("data-src-light");
      if (target && img.getAttribute("src") !== target) {
        img.setAttribute("src", target);
      }
    });

    document.querySelectorAll("source[data-src-light][data-src-dark]").forEach((source) => {
      const target = isDark ? source.getAttribute("data-src-dark") : source.getAttribute("data-src-light");
      if (target && source.getAttribute("srcset") !== target) {
        source.setAttribute("srcset", target);
      }
    });

    document.querySelectorAll("img[src]").forEach((img) => {
      if (img.hasAttribute("data-src-light") && img.hasAttribute("data-src-dark")) return;
      const raw = img.getAttribute("src") || "";
      const qIdx = raw.indexOf("?");
      const base = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
      const qs = qIdx >= 0 ? raw.slice(qIdx) : "";
      const match = base.match(/^(.*?-(?:print-)?)(?:light|dark)(\.(?:png|webp|jpg|jpeg))$/i);
      if (!match) return;
      const target = `${match[1]}${isDark ? "dark" : "light"}${match[2]}${qs}`;
      if (raw !== target) {
        img.setAttribute("src", target);
      }
    });
  };

  const updateThemeButton = (mode) => {
    const btn = document.getElementById("loja-theme-toggle");
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(mode === "dark"));
    btn.textContent = mode === "dark" ? "Claro" : "Escuro";
  };

  const applyTheme = (mode) => {
    const next = mode === "light" ? "light" : "dark";
    isApplyingTheme = true;
    try {
      document.documentElement.setAttribute("data-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.classList.toggle("light", next === "light");
      if (document.body) {
        document.body.setAttribute("data-theme", next);
        document.body.classList.toggle("dark", next === "dark");
        document.body.classList.toggle("light", next === "light");
      }
      try {
        for (const key of THEME_KEYS) localStorage.setItem(key, next);
      } catch (_) {}
      updateThemeButton(next);
      syncThemeMedia(next);
    } finally {
      isApplyingTheme = false;
    }
    try {
      window.dispatchEvent(new CustomEvent("ta:themechange", { detail: { theme: next } }));
    } catch (_) {}
  };

  const isNavMatch = (path, match) => {
    return path === match || path.startsWith(match + "/") || path.startsWith(match + ".");
  };

  const cleanupLegacyChrome = () => {
    document.getElementById("ta-header")?.remove();
    document.getElementById("site-footer")?.remove();
    document.querySelectorAll("footer.ta-footer").forEach((el) => el.remove());
    document.querySelectorAll("body > footer:not(#loja-footer)").forEach((el) => el.remove());
    const footers = document.querySelectorAll("#loja-footer");
    if (footers.length > 1) {
      for (let i = 1; i < footers.length; i++) footers[i].remove();
    }
  };

  const setMenuOpen = (open, focusToggle = false) => {
    const navHost = document.getElementById("site-navbar");
    const header = document.getElementById("ta-header-loja");
    const toggle = document.getElementById("ta-menu-toggle");
    if (!header || !toggle) return;
    const next = Boolean(open);
    header.classList.toggle("is-menu-open", next);
    if (next && navHost) navHost.classList.remove("ta-nav-hidden");
    toggle.setAttribute("aria-expanded", String(next));
    toggle.setAttribute("aria-label", next ? "Fechar menu de navegação" : "Abrir menu de navegação");
    if (!next && focusToggle) toggle.focus();
  };

  const bindHeadroomScroll = () => {
    if (window.__taHeadroomBound) return;
    window.__taHeadroomBound = true;

    let lastY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    let ticking = false;

    const update = () => {
      ticking = false;
      const navHost = document.getElementById("site-navbar");
      const header = document.getElementById("ta-header-loja");
      if (!navHost) return;

      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const menuOpen = Boolean(header && header.classList.contains("is-menu-open"));

      if (menuOpen || y <= 120) {
        navHost.classList.remove("ta-nav-hidden");
        lastY = y;
        return;
      }

      const delta = y - lastY;
      if (delta > 6) {
        navHost.classList.add("ta-nav-hidden");
        lastY = y;
      } else if (delta < 0) {
        navHost.classList.remove("ta-nav-hidden");
        lastY = y;
      }
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );

    document.addEventListener("focusin", (e) => {
      const navHost = document.getElementById("site-navbar");
      if (navHost && e.target && navHost.contains(e.target)) {
        navHost.classList.remove("ta-nav-hidden");
      }
    });
  };

  const bindMenuEvents = () => {
    const header = document.getElementById("ta-header-loja");
    const toggle = document.getElementById("ta-menu-toggle");
    const nav = document.getElementById("ta-nav-main");
    if (!header || !toggle || !nav) return;

    if (toggle.dataset.bound !== "1") {
      toggle.dataset.bound = "1";
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        setMenuOpen(!expanded);
      });
    }

    if (nav.dataset.bound !== "1") {
      nav.dataset.bound = "1";
      nav.addEventListener("click", (e) => {
        if (e.target && e.target.closest("a")) {
          setMenuOpen(false);
        }
      });
    }

    if (!window.__taMenuGlobalBound) {
      window.__taMenuGlobalBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const h = document.getElementById("ta-header-loja");
          if (h && h.classList.contains("is-menu-open")) {
            setMenuOpen(false, true);
          }
        }
      });
      document.addEventListener("click", (e) => {
        const h = document.getElementById("ta-header-loja");
        if (h && h.classList.contains("is-menu-open") && !h.contains(e.target)) {
          setMenuOpen(false);
        }
      });
      window.addEventListener("resize", () => {
        if (window.innerWidth > 820) {
          setMenuOpen(false);
        }
      });
    }
  };

  const bindBackToTop = () => {
    if (!document.body) return;
    let btn = document.getElementById("ta-back-to-top");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "ta-back-to-top";
      btn.type = "button";
      btn.setAttribute("aria-label", "Voltar ao topo");
      btn.setAttribute("title", "Voltar ao topo");
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
      document.body.appendChild(btn);
    }

    if (btn.dataset.bound !== "1") {
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const reduced =
          window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      });
    }

    if (window.__taBackToTopScrollBound) return;
    window.__taBackToTopScrollBound = true;

    let ticking = false;
    const syncVisibility = () => {
      ticking = false;
      const el = document.getElementById("ta-back-to-top");
      if (!el) return;
      const y = window.scrollY || window.pageYOffset || 0;
      el.classList.toggle("is-visible", y > 400);
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(syncVisibility);
        }
      },
      { passive: true }
    );
    syncVisibility();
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
    if (navHost && navHost.dataset.taRendered !== "1") {
      navHost.dataset.sharedNav = "1";
      navHost.dataset.taRendered = "1";
      const navHtml = CFG.nav
        .map((item) => {
          const active = isNavMatch(path, item.match) ? ' aria-current="page" class="is-active"' : "";
          return `<a href="${item.href}"${active}>${item.label}</a>`;
        })
        .join("");
      navHost.innerHTML = `
        <header class="ta-site ta-loja-header" id="ta-header-loja">
          <div class="ta-wrap">
            <a class="ta-brand" href="${CFG.homeHref}">
              <img src="${CFG.avatarUrl}" alt="Tyago Alves" width="34" height="34" loading="eager">
              <span>${CFG.brandHtml}</span>
            </a>
            <nav id="ta-nav-main" class="ta-nav" aria-label="Navegação principal">
              ${navHtml}
              <a class="ta-cta ta-cta-mobile" href="${CFG.cta.href}">${CFG.cta.label}</a>
            </nav>
            <div class="ta-actions">
              <a class="ta-cta" href="${CFG.cta.href}">${CFG.cta.label}</a>
              <button id="ta-lang-toggle" type="button" aria-label="Switch language (PT-BR / EN)" title="Mudar idioma: PT-BR / EN"><span aria-hidden="true">🌐</span><span>PT-BR</span></button>
              <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro" aria-pressed="true">Claro</button>
              <button id="ta-menu-toggle" class="ta-menu-toggle" type="button" aria-label="Abrir menu de navegação" aria-expanded="false" aria-controls="ta-nav-main">
                <span class="ta-burger" aria-hidden="true"><span></span><span></span><span></span></span>
              </button>
            </div>
          </div>
        </header>
      `;
    }

    cleanupLegacyChrome();

    let footer = document.getElementById("loja-footer");
    if (!footer && document.body) {
      footer = document.createElement("footer");
      footer.id = "loja-footer";
      footer.setAttribute("aria-label", "Rodapé do site");
      document.body.appendChild(footer);
    }
    if (footer && footer.dataset.taRendered !== "1") {
      footer.dataset.taRendered = "1";
      const colsHtml = CFG.footer.columns
        .map((col) => {
          const lis = col.links
            .map((l) => {
              const extra = l.external && l.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
              return `<li><a href="${l.href}"${extra}>${l.label}</a></li>`;
            })
            .join("");
          return `<div><strong>${col.title}</strong><ul>${lis}</ul></div>`;
        })
        .join("");

      footer.innerHTML = `
        <div class="loja-footer-inner">
          <div class="loja-footer-grid">
            <div class="loja-footer-brand">
              <a class="loja-footer-logo" href="${CFG.homeHref}">
                <img class="ta-avatar" width="24" height="24" src="${CFG.avatarUrl}" alt="Foto de perfil de Tyago Alves">
                <span>${CFG.brandHtml}</span>
              </a>
              <p>${CFG.footer.tagline}</p>
              <div class="ta-terminal-prompt" aria-label="Prompt de terminal Linux"><span class="ta-prompt-user">tyago@linux</span>:<span class="ta-prompt-path">~</span>$ whoami</div>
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

    const btn = document.getElementById("loja-theme-toggle");
    if (btn && btn.dataset.bound !== "1") {
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => applyTheme(getTheme() === "dark" ? "light" : "dark"));
    }

    const langBtn = document.getElementById("ta-lang-toggle");
    if (langBtn && langBtn.dataset.bound !== "1") {
      langBtn.dataset.bound = "1";
      const label = langBtn.querySelector("span:last-child");
      let currentLang = "pt-BR";
      try {
        currentLang = localStorage.getItem("ta-lang") === "en" ? "en" : "pt-BR";
      } catch (_) {}
      if (label) label.textContent = currentLang === "en" ? "EN" : "PT-BR";

      // Load native i18n module automatically
      if (!document.querySelector('script[src*="assets/js/i18n.js"]')) {
        const s = document.createElement("script");
        s.src = "/assets/js/i18n.js";
        s.defer = true;
        (document.head || document.documentElement).appendChild(s);
      }

      langBtn.addEventListener("click", () => {
        const next = currentLang === "pt-BR" ? "en" : "pt-BR";
        currentLang = next;
        if (typeof window.__taSetLang === "function") {
          window.__taSetLang(next);
        } else {
          try {
            localStorage.setItem("ta-lang", next);
          } catch (_) {}
          if (label) label.textContent = next === "en" ? "EN" : "PT-BR";
          document.documentElement.lang = next;
        }
      });
    }

    bindMenuEvents();
    bindHeadroomScroll();
    bindBackToTop();
    applyTheme(getTheme());
  };

  window.__taSyncThemeMedia = syncThemeMedia;
  window.__taGetTheme = getTheme;
  window.__taApplyTheme = applyTheme;
  window.__taRenderNav = render;

  // Apply persisted theme immediately to avoid flash before DOMContentLoaded
  const initialTheme = getTheme();
  document.documentElement.setAttribute("data-theme", initialTheme);
  document.documentElement.classList.toggle("dark", initialTheme === "dark");
  document.documentElement.classList.toggle("light", initialTheme === "light");

  // Observe external mutations to <html data-theme>
  const themeObserver = new MutationObserver(() => {
    if (isApplyingTheme) return;
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr !== "light" && attr !== "dark") return;
    document.documentElement.classList.toggle("dark", attr === "dark");
    document.documentElement.classList.toggle("light", attr === "light");
    if (document.body) {
      document.body.setAttribute("data-theme", attr);
      document.body.classList.toggle("dark", attr === "dark");
      document.body.classList.toggle("light", attr === "light");
    }
    updateThemeButton(attr);
    syncThemeMedia(attr);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });

  window.addEventListener("storage", (e) => {
    if (e.key && THEME_KEYS.includes(e.key) && (e.newValue === "light" || e.newValue === "dark")) {
      applyTheme(e.newValue);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, { once: true });
  } else {
    render();
  }
  window.addEventListener(
    "load",
    () => {
      cleanupLegacyChrome();
      syncThemeMedia(getTheme());
    },
    { once: true }
  );
})();
