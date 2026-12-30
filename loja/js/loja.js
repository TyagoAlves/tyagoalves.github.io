(async function () {
  const grid = document.getElementById("loja-grid");
  const busca = document.getElementById("loja-busca");
  const filtros = document.getElementById("loja-filtros");
  if (!grid) return;

  let tipoAtivo = "todos";
  const res = await fetch("data/produtos.json", { cache: "no-store" });
  const itens = await res.json();

  function render() {
    const q = (busca?.value || "").trim().toLowerCase();
    const filtrados = itens.filter((item) => {
      const okTipo = tipoAtivo === "todos" || item.tipo === tipoAtivo;
      const texto = `${item.nome} ${item.categoria} ${item.resumo} ${item.marketplace || ""}`.toLowerCase();
      return okTipo && (!q || texto.includes(q));
    });

    grid.innerHTML = filtrados.map((item) => {
      const preco = typeof item.preco_brl === "number"
        ? (item.preco_brl === 0 ? "Gratuito / Base" : `R$ ${item.preco_brl.toFixed(2).replace(".", ",")}`)
        : `Marketplace: ${item.marketplace || "Externo"}`;
      return `
        <article class="loja-card">
          <div class="loja-meta">
            <span>${item.categoria}</span>
            <span>·</span>
            <span>${item.status}</span>
          </div>
          <h2 style="margin:0;font-size:1.1rem">${item.nome}</h2>
          <p style="margin:0;font-size:.92rem">${item.resumo}</p>
          <div class="loja-meta"><strong>${preco}</strong></div>
          <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap">
            ${/^https?:/i.test(item.url || "") ? `<a class="btn blue" href="${item.url}" target="_blank" rel="noopener sponsored">${item.cta || "Abrir"}</a>` : `<a class="btn blue" href="${item.url}">${item.cta || "Abrir"}</a>`}
          </div>
        </article>
      `;
    }).join("") || "<div class=\"loja-card\" style=\"grid-column:1/-1;text-align:center;padding:32px 16px\"><h2 style=\"margin:0 0 8px\">Em breve, novidades!</h2><p style=\"margin:0;opacity:.85\">O catálogo da loja está sendo preparado. Volte em breve para conferir ferramentas, templates e curadoria selecionada.</p></div>";
  }

  filtros?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tipo]");
    if (!btn) return;
    tipoAtivo = btn.dataset.tipo;
    render();
  });
  busca?.addEventListener("input", render);
  render();
})();
