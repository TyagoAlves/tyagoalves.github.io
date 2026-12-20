(function () {
  var root = document.documentElement;
  var btn = document.getElementById("theme-toggle");
  var sun = document.getElementById("theme-icon-sun");
  var moon = document.getElementById("theme-icon-moon");
  var label = document.getElementById("theme-label");
  var header = document.getElementById("site-header");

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

  if (header) {
    function onScroll() {
      header.classList.toggle("scrolled", window.scrollY > 12);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
