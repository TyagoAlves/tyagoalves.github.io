window.__taRenderNav = (() => {
  const host = document.getElementById("site-navbar") || document.querySelector("[data-shared-nav]");
  if (!host) return;

  const rawPath = window.location.pathname || "/";
  const cleanPath = rawPath.replace(/\/+$/, "") || "/";
  const parts = cleanPath.split("/").filter(Boolean);
  const repoIdx = parts.indexOf("tyagoalves.github.io");
  const relParts = repoIdx >= 0 ? parts.slice(repoIdx + 1) : parts;
  const depth = relParts.length > 0 && relParts[relParts.length - 1].endsWith(".html")
    ? relParts.length - 1
    : relParts.length;
  const prefix = depth === 0 ? "./" : "../".repeat(depth);

  const isLoja = cleanPath.includes("/loja");
  const isProjetos = cleanPath.includes("/projetos");
  const avatarUrl = "https://avatars.githubusercontent.com/u/111445741?v=4";

  const navItems = [
    { label: "Loja", href: `${prefix}loja/`, active: isLoja },
    { label: "Projetos", href: `${prefix}projetos/`, active: isProjetos },
    { label: "Guias", href: `${prefix}guias/`, active: cleanPath.includes("/guias") },
    { label: "Sobre", href: `${prefix}sobre/`, active: cleanPath.includes("/sobre") },
  ];

  const linksHtml = navItems.map((item) =>
    `<a href="${item.href}"${item.active ? ' aria-current="page" class="is-active"' : ""}>${item.label}</a>`
  ).join("");

  host.innerHTML = `
    <header class="ta-site ta-loja-header" id="ta-header-loja" style="background:#111317;color:#f4f6f8;border-bottom:1px solid rgba(255,255,255,.08);">
      <div class="ta-wrap" style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 20px;max-width:1200px;margin:0 auto;">
        <a class="ta-brand" href="${prefix}" style="display:inline-flex;align-items:center;gap:10px;color:#f4f6f8;text-decoration:none;white-space:nowrap;">
          <img src="${avatarUrl}" alt="Tyago Alves" width="34" height="34" loading="eager" style="border-radius:999px;object-fit:cover;">
          <span>Tyago<strong>Alves</strong></span>
        </a>
        <nav class="ta-nav" aria-label="Navegação principal" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
          ${linksHtml}
        </nav>
        <div class="ta-actions" style="display:inline-flex;align-items:center;gap:10px;white-space:nowrap;">
          <a class="btn blue" href="${prefix}loja/#catalogo" style="display:inline-flex;align-items:center;padding:7px 14px;border-radius:999px;background:#2568ef;color:#fff;text-decoration:none;font-weight:600;font-size:.875rem;">Explorar produtos</a>
          <button id="loja-theme-toggle" type="button" aria-label="Alternar tema claro ou escuro" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#f4f6f8;font-size:.875rem;cursor:pointer;">Escuro</button>
        </div>
      </div>
    </header>
  `;

  const btn = document.getElementById("loja-theme-toggle");
  const syncLabel = () => {
    if (!btn) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark"
      || document.body.classList.contains("dark");
    btn.textContent = isDark ? "Claro" : "Escuro";
  };
  syncLabel();

  if (btn) {
    btn.addEventListener("click", () => {
      if (typeof window.toggleTheme === "function") {
        window.toggleTheme();
      } else {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch (_) {}
      }
      setTimeout(syncLabel, 0);
    });
  }
});
window.__taRenderNav();
