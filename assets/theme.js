(function () {
  var root = document.documentElement;
  var btn = document.getElementById("theme-toggle");
  var sun = document.getElementById("theme-icon-sun");
  var moon = document.getElementById("theme-icon-moon");
  var label = document.getElementById("theme-label");
  var header = document.getElementById("site-header");
  var menuBtn = document.getElementById("menu-toggle");
  var mainNav = document.getElementById("main-nav") || document.getElementById("mobile-nav");

  function applyUI(theme) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", theme);
    if (sun) sun.style.display = isDark ? "block" : "none";
    if (moon) moon.style.display = isDark ? "none" : "block";
    if (label) label.textContent = isDark ? "Claro" : "Escuro";
    if (btn) {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("title", isDark ? "Mudar para tema claro" : "Mudar para tema escuro");
    }
  }

  var current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
  applyUI(current);

  if (btn) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyUI(next);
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

  document.querySelectorAll("pre").forEach(function (pre) {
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
        navigator.clipboard.writeText(text).then(function () {
          copy.textContent = "Copiado!";
          setTimeout(function () { copy.textContent = "Copiar"; }, 1800);
        });
      }
    });
    wrapper.appendChild(copy);
  });
})();
