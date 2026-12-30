/* Interações das páginas de projeto: copiar código, mídia por tema e lightbox leve */
(function () {
  function markCopied(btn) {
    btn.textContent = "Copiado!";
    setTimeout(function () {
      btn.textContent = "Copiar";
    }, 1800);
  }

  function fallbackCopy(text, btn) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      if (document.execCommand("copy")) markCopied(btn);
      document.body.removeChild(ta);
    } catch (_) {}
  }

  function initCodeCopy() {
    document.querySelectorAll("pre").forEach(function (pre) {
      if (pre.parentElement && pre.parentElement.classList.contains("code-block")) return;
      var code = pre.querySelector("code");
      if (!code) return;
      var wrapper = document.createElement("div");
      wrapper.className = "code-block";
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "copy-btn";
      copy.textContent = "Copiar";
      copy.addEventListener("click", function () {
        var text = code.textContent || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () {
              markCopied(copy);
            },
            function () {
              fallbackCopy(text, copy);
            }
          );
        } else {
          fallbackCopy(text, copy);
        }
      });
      wrapper.appendChild(copy);
    });
  }

  function syncThemeMedia() {
    if (typeof window.__taSyncThemeMedia === "function") {
      window.__taSyncThemeMedia();
      return;
    }
    var isDark =
      document.documentElement.getAttribute("data-theme") !== "light" &&
      !document.documentElement.classList.contains("light");

    document.querySelectorAll("img[data-src-light][data-src-dark]").forEach(function (img) {
      var target = isDark ? img.getAttribute("data-src-dark") : img.getAttribute("data-src-light");
      if (target && img.getAttribute("src") !== target) img.setAttribute("src", target);
    });

    document.querySelectorAll("source[data-src-light][data-src-dark]").forEach(function (srcEl) {
      var target = isDark ? srcEl.getAttribute("data-src-dark") : srcEl.getAttribute("data-src-light");
      if (target && srcEl.getAttribute("srcset") !== target) srcEl.setAttribute("srcset", target);
    });

    document.querySelectorAll("img[src]").forEach(function (img) {
      if (img.hasAttribute("data-src-light") && img.hasAttribute("data-src-dark")) return;
      var raw = img.getAttribute("src") || "";
      var qIdx = raw.indexOf("?");
      var base = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
      var qs = qIdx >= 0 ? raw.slice(qIdx) : "";
      var m = base.match(/^(.*?-(?:print-)?)(?:light|dark)(\.(?:png|webp|jpg|jpeg))$/i);
      if (!m) return;
      var target = m[1] + (isDark ? "dark" : "light") + m[2] + qs;
      if (raw !== target) img.setAttribute("src", target);
    });
  }

  function initCoverLightbox() {
    var covers = document.querySelectorAll("figure.cover img");
    if (!covers.length) return;

    var overlay = null;
    var overlayImg = null;
    var overlayCap = null;
    var lastTrigger = null;

    function closeLightbox() {
      if (!overlay) return;
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      document.documentElement.style.overflow = "";
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    function ensureOverlay() {
      if (overlay) return overlay;
      overlay = document.createElement("div");
      overlay.id = "ta-lightbox";
      overlay.className = "ta-lightbox";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Visualização ampliada da imagem");
      overlay.setAttribute("aria-hidden", "true");

      overlay.innerHTML =
        '<button type="button" class="ta-lightbox-close" aria-label="Fechar imagem ampliada">×</button>' +
        '<div class="ta-lightbox-inner">' +
        '<img class="ta-lightbox-img" alt="">' +
        '<p class="ta-lightbox-cap"></p>' +
        "</div>";

      overlayImg = overlay.querySelector(".ta-lightbox-img");
      overlayCap = overlay.querySelector(".ta-lightbox-cap");
      var closeBtn = overlay.querySelector(".ta-lightbox-close");

      closeBtn.addEventListener("click", closeLightbox);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closeLightbox();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && overlay && overlay.classList.contains("is-open")) {
          closeLightbox();
        }
      });

      document.body.appendChild(overlay);
      return overlay;
    }

    function openLightbox(img) {
      ensureOverlay();
      lastTrigger = img;
      var figure = img.closest("figure");
      var figcap = figure ? figure.querySelector("figcaption") : null;
      var caption = (figcap && figcap.textContent ? figcap.textContent.trim() : "") || img.alt || "";

      overlayImg.src = img.currentSrc || img.src;
      overlayImg.alt = img.alt || caption;
      overlayCap.textContent = caption;
      overlayCap.style.display = caption ? "block" : "none";

      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      document.documentElement.style.overflow = "hidden";
      var closeBtn = overlay.querySelector(".ta-lightbox-close");
      if (closeBtn) closeBtn.focus();
    }

    covers.forEach(function (img) {
      if (img.dataset.taLightbox === "1") return;
      img.dataset.taLightbox = "1";
      img.style.cursor = "zoom-in";
      if (!img.hasAttribute("tabindex")) img.setAttribute("tabindex", "0");
      img.addEventListener("click", function () {
        openLightbox(img);
      });
      img.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(img);
        }
      });
    });
  }

  function getThemeMode() {
    var attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return document.documentElement.classList.contains("light") ? "light" : "dark";
  }

  function initReadProgress() {
    if (document.getElementById("ta-read-progress")) return;
    if (!document.body) return;

    var track = document.createElement("div");
    track.id = "ta-read-progress";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Progresso de leitura");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", "0");

    var bar = document.createElement("div");
    bar.className = "ta-read-progress-bar";
    track.appendChild(bar);
    document.body.prepend(track);

    var ticking = false;
    function update() {
      ticking = false;
      var docEl = document.documentElement;
      var scrollTop = window.scrollY || docEl.scrollTop || 0;
      var maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
      var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      track.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    }

    function schedule() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
  }

  function isCommentableDetailPage() {
    var path = (window.location && window.location.pathname) || "";
    if (/\/wintools(?:\/|$)/i.test(path)) return false;
    return /\/(?:projetos|videos)\/[^/]+\/(?:index\.html)?$/i.test(path);
  }

  function syncUtterancesTheme() {
    var frame = document.querySelector("#comentarios iframe.utterances-frame");
    if (!frame || !frame.contentWindow) return;
    var theme = getThemeMode() === "light" ? "github-light" : "github-dark";
    try {
      frame.contentWindow.postMessage(
        { type: "set-theme", theme: theme },
        "https://utteranc.es"
      );
    } catch (_) {}
  }

  function initComments() {
    if (!isCommentableDetailPage()) return;
    if (document.getElementById("comentarios")) return;

    var articleBody = document.querySelector(".article-body");
    var faqSection = document.getElementById("faq");
    var mainWrap = document.querySelector("main.wrap");
    if (!articleBody && !mainWrap) return;

    var section = document.createElement("section");
    section.id = "comentarios";
    section.setAttribute("aria-labelledby", "comentarios-titulo");

    var heading = document.createElement("h2");
    heading.id = "comentarios-titulo";
    heading.innerHTML = 'Comentários<span class="dot">.</span>';
    section.appendChild(heading);

    var sub = document.createElement("p");
    sub.className = "comments-sub";
    sub.innerHTML =
      'Espaço aberto para dúvidas, sugestões e feedback técnico. Os comentários são autenticados com segurança via GitHub Issues (sem cadastro extra) — você também pode acompanhar ou abrir um tópico direto em ' +
      '<a href="https://github.com/TyagoAlves/tyagoalves.github.io/issues" target="_blank" rel="noopener">GitHub Issues</a>.';
    section.appendChild(sub);

    var box = document.createElement("div");
    box.className = "comments-box";
    section.appendChild(box);

    if (faqSection && faqSection.parentNode) {
      faqSection.insertAdjacentElement("afterend", section);
    } else if (articleBody) {
      articleBody.appendChild(section);
    } else if (mainWrap) {
      var sidebar = mainWrap.querySelector("aside.sidebar");
      if (sidebar) {
        mainWrap.insertBefore(section, sidebar);
      } else {
        mainWrap.appendChild(section);
      }
    }

    var toc = document.querySelector(".toc-pills");
    if (toc && !toc.querySelector('a[href="#comentarios"]')) {
      var pill = document.createElement("a");
      pill.href = "#comentarios";
      pill.textContent = "Comentários";
      toc.appendChild(pill);
    }

    var script = document.createElement("script");
    script.src = "https://utteranc.es/client.js";
    script.setAttribute("repo", "TyagoAlves/tyagoalves.github.io");
    script.setAttribute("issue-term", "pathname");
    script.setAttribute("label", "comentario");
    script.setAttribute("theme", getThemeMode() === "light" ? "github-light" : "github-dark");
    script.setAttribute("crossorigin", "anonymous");
    script.async = true;
    box.appendChild(script);

    var frameObserver = new MutationObserver(function () {
      var frame = box.querySelector("iframe.utterances-frame");
      if (frame && frame.dataset.taThemeBound !== "1") {
        frame.dataset.taThemeBound = "1";
        frame.addEventListener("load", syncUtterancesTheme);
        syncUtterancesTheme();
      }
    });
    frameObserver.observe(box, { childList: true, subtree: true });
  }

  function handleThemeSync() {
    syncThemeMedia();
    syncUtterancesTheme();
  }

  function init() {
    initCodeCopy();
    syncThemeMedia();
    initCoverLightbox();
    initReadProgress();
    initComments();
  }

  new MutationObserver(handleThemeSync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "class"]
  });
  window.addEventListener("ta:themechange", handleThemeSync);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
  window.addEventListener("load", handleThemeSync, { once: true });
})();
