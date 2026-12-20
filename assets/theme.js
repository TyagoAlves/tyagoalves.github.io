/* Interações específicas das páginas de projeto (botão copiar nos blocos de código) */
(function () {
  function markCopied(btn) {
    btn.textContent = "Copiado!";
    setTimeout(function () { btn.textContent = "Copiar"; }, 1800);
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
    } catch (e) {}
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
          markCopied(copy);
        }, function () {
          fallbackCopy(text, copy);
        });
      } else {
        fallbackCopy(text, copy);
      }
    });
    wrapper.appendChild(copy);
  });
})();
