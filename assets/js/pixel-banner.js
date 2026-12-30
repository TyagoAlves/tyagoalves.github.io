/* Interactive Pixel-Art Dev-Desk Banner controller:
 * - Pause/Play toggle with localStorage persistence
 * - Respects prefers-reduced-motion
 * - Runs animations only while visible in viewport and tab is active
 */
(function () {
  "use strict";

  var STORAGE_KEY = "ta-pixel-motion";
  var banners = Array.prototype.slice.call(document.querySelectorAll(".ta-pixel-banner"));
  if (!banners.length) return;

  var reducedQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: null, addListener: null };

  function readSavedPref() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      if (val === "paused" || val === "running") return val;
    } catch (_) {}
    return null;
  }

  function writeSavedPref(val) {
    try {
      localStorage.setItem(STORAGE_KEY, val);
    } catch (_) {}
  }

  var savedPref = readSavedPref();
  var userPaused = savedPref ? savedPref === "paused" : Boolean(reducedQuery.matches);
  var userForcedRun = savedPref === "running";

  var states = banners.map(function (el) {
    return {
      el: el,
      visible: true,
      btn: el.querySelector(".ta-pixel-toggle")
    };
  });

  function syncBanner(state) {
    var shouldAnimate = state.visible && !document.hidden && !userPaused;
    state.el.classList.toggle("is-animated", shouldAnimate);
    state.el.classList.toggle("is-paused", userPaused);
    state.el.classList.toggle("is-user-forced", userForcedRun && !userPaused);

    if (state.btn) {
      var labelEl = state.btn.querySelector(".ta-pixel-toggle__label");
      var nextText = userPaused ? "Animar" : "Pausar";
      if (labelEl) {
        labelEl.textContent = nextText;
      } else {
        state.btn.textContent = nextText;
      }
      state.btn.setAttribute("aria-pressed", String(userPaused));
      state.btn.setAttribute(
        "aria-label",
        userPaused ? "Retomar animação do banner pixel-art" : "Pausar animação do banner pixel-art"
      );
    }
  }

  function syncAll() {
    states.forEach(syncBanner);
  }

  states.forEach(function (state) {
    if (state.btn) {
      state.btn.addEventListener("click", function () {
        userPaused = !userPaused;
        userForcedRun = !userPaused;
        writeSavedPref(userPaused ? "paused" : "running");
        syncAll();
      });
    }
  });

  if (typeof window.IntersectionObserver === "function") {
    var observer = new window.IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          for (var i = 0; i < states.length; i++) {
            if (states[i].el === entry.target) {
              states[i].visible = entry.isIntersecting;
              syncBanner(states[i]);
              break;
            }
          }
        });
      },
      { threshold: 0.05 }
    );
    states.forEach(function (state) {
      observer.observe(state.el);
    });
  }

  document.addEventListener("visibilitychange", syncAll);

  var onReducedChange = function (e) {
    if (!readSavedPref()) {
      userPaused = Boolean(e.matches);
      userForcedRun = false;
      syncAll();
    }
  };

  if (typeof reducedQuery.addEventListener === "function") {
    reducedQuery.addEventListener("change", onReducedChange);
  } else if (typeof reducedQuery.addListener === "function") {
    reducedQuery.addListener(onReducedChange);
  }

  syncAll();
})();
