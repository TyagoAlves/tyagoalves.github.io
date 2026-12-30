(() => {
  const syncPrints = () => {
    const theme =
      document.documentElement.getAttribute("data-theme") ||
      (document.body && document.body.getAttribute("data-theme")) ||
      "dark";

    document.querySelectorAll("img[src]").forEach((img) => {
      const raw = img.getAttribute("src") || "";
      const base = raw.split("?")[0];
      const m = base.match(/^(.*?)-(?:light|dark)(\.(?:png|webp|jpg|jpeg))$/i);
      if (!m) return;
      const target = `${m[1]}-${theme === "light" ? "light" : "dark"}${m[2]}`;
      if (base !== target) {
        img.dataset.taThemeSynced = theme;
        img.setAttribute("src", target);
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncPrints, { once: true });
  } else {
    syncPrints();
  }
  window.addEventListener("load", syncPrints, { once: true });
  new MutationObserver(syncPrints).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "class"],
  });
})();
