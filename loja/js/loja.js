(() => {
  const state = { items: [], tipo: "todos", modelo: "", busca: "" };

  const els = {
    grid: document.getElementById("loja-grid"),
    destaques: document.getElementById("loja-destaques"),
    recomendados: document.getElementById("loja-recomendados"),
    afiliados: document.getElementById("loja-afiliados"),
    filtros: document.getElementById("loja-filtros"),
    busca: document.getElementById("loja-busca"),
  };

  const isExternal = (url = "") => /^https?:/i.test(url);

  const badgeModelo = (item) => {
    const tipo = String(item.tipo || "").toLowerCase();
    const raw = String(item.modelo || item.preco || item.status || "").toLowerCase();
    if (tipo === "afiliado" || raw.includes("afiliad")) return "Afiliado";
    if (raw.includes("grat") || raw.includes("free") || raw === "0") return "Gratuito";
    return "Pago";
  };

  const cardHtml = (item) => {
    const url = item.url || "./";
    const cta = (item.cta && item.cta !== "Ver detalhes") ? item.cta : "Ver detalhes";
    const badge = badgeModelo(item);
    const attrs = isExternal(url)
      ? ' target="_blank" rel="noopener sponsored"'
      : "";
    return `
      <article class="loja-card">
        ${item.imagem ? `<img src="${item.imagem}" alt="${item.nome || item.titulo || "Item"}" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;margin-bottom:4px;">` : ""}
        <div class="loja-meta">
          <span>${item.categoria || "Recurso"}</span>
          <span>·</span>
          <span class="loja-badge">${badge}</span>
        </div>
        <h3 style="margin:0;font-size:1.08rem">${item.nome || item.titulo || "Item"}</h3>
        <p style="margin:0;font-size:.92rem">${item.resumo || item.descricao || ""}</p>
        <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn blue" href="${url}"${attrs}>${cta}</a>
        </div>
      </article>
    `;
  };

  const matches = (item) => {
    const tipo = String(item.tipo || "").toLowerCase();
    const badge = badgeModelo(item).toLowerCase();
    if (state.tipo !== "todos" && tipo !== state.tipo) return false;
    if (state.modelo) {
      const rawModelo = String(item.modelo || item.preco || item.status || "").toLowerCase();
      if (state.modelo === "pago") {
        const isPaid = badge === "pago" || rawModelo.includes("pago") || rawModelo.includes("consulta");
        if (!isPaid) return false;
      } else if (badge !== state.modelo) {
        return false;
      }
    }
    if (state.busca) {
      const hay = `${item.nome || ""} ${item.titulo || ""} ${item.categoria || ""} ${item.resumo || ""} ${item.descricao || ""}`.toLowerCase();
      if (!hay.includes(state.busca)) return false;
    }
    return true;
  };

  const renderGrid = (container, list, emptyMsg) => {
    if (!container) return;
    container.innerHTML = list.length
      ? list.map(cardHtml).join("")
      : `<p class="loja-meta">${emptyMsg}</p>`;
  };

  const syncButtons = () => {
    if (!els.filtros) return;
    els.filtros.querySelectorAll("button").forEach((btn) => {
      const activeTipo = btn.dataset.tipo && btn.dataset.tipo === state.tipo && !state.modelo;
      const activeModelo = btn.dataset.modelo && btn.dataset.modelo === state.modelo;
      btn.classList.toggle("active", Boolean(activeTipo || activeModelo));
      btn.setAttribute("aria-pressed", String(Boolean(activeTipo || activeModelo)));
    });
  };

  const render = () => {
    const filtered = state.items.filter(matches);
    const destaques = state.items.filter((i) => i.destaque).slice(0, 2);
    const recomendados = state.items.filter((i) => i.recomendado).slice(0, 3);
    const afiliados = state.items.filter((i) => String(i.tipo || "").toLowerCase() === "afiliado");

    renderGrid(els.destaques, destaques.length ? destaques : state.items.slice(0, 2), "Sem destaques no momento.");
    renderGrid(els.recomendados, recomendados.length ? recomendados : state.items.slice(0, 3), "Sem recomendações no momento.");
    renderGrid(els.afiliados, afiliados, "Nenhum item de afiliado cadastrado.");
    renderGrid(els.grid, filtered, "Nenhum item encontrado para o filtro atual.");
    syncButtons();
  };

  if (els.filtros) {
    els.filtros.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      if (btn.dataset.tipo) {
        state.tipo = btn.dataset.tipo;
        state.modelo = "";
      } else if (btn.dataset.modelo) {
        state.modelo = state.modelo === btn.dataset.modelo ? "" : btn.dataset.modelo;
      }
      render();
    });
  }

  if (els.busca) {
    els.busca.addEventListener("input", () => {
      state.busca = els.busca.value.trim().toLowerCase();
      render();
    });
  }

  const loadCatalog = async () => {
    for (const url of ["data/produtos.json", "produtos.json"]) {
      try {
        const r = await fetch(url, { cache: "no-store" });
        if (!r.ok) continue;
        const data = await r.json();
        const items = Array.isArray(data) ? data : (data.items || data.produtos || []);
        if (items.length) {
          state.items = items;
          break;
        }
      } catch (err) {
        console.warn("Loja: falha ao carregar", url, err);
      }
    }
    render();
  };
  const updateCategoryCounts = () => {
    const chips = document.querySelectorAll("#loja-categorias-chips .loja-chip");
    if (!chips.length || !state.items.length) return;
    chips.forEach((chip) => {
      const href = (chip.getAttribute("href") || "").replace(/\/$/, "");
      if (!href || chip.dataset.counted) return;
      const count = state.items.filter((i) => String(i.url || "").replace(/\/$/, "") === href).length;
      if (count > 0) {
        const badge = document.createElement("span");
        badge.textContent = ` (${count})`;
        badge.style.opacity = ".65";
        badge.style.fontSize = ".82em";
        chip.appendChild(badge);
        chip.dataset.counted = "1";
      }
    });
  };

  const origRender = render;
  const wrappedLoad = async () => {
    await loadCatalog();
    updateCategoryCounts();
    origRender();
  };
  wrappedLoad();
})();
