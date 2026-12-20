/* Interações específicas das páginas de projeto (botão copiar nos blocos de código) */
(function () {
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
