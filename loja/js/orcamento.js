(() => {
  "use strict";

  const EMAIL = "tyagoalvesds@outlook.com.br";

  const serviceGrid = document.getElementById("orc-service-grid");
  const modeGroup = document.getElementById("orc-mode-group");
  const modeHint = document.getElementById("orc-mode-hint");
  const urgencyGroup = document.getElementById("orc-urgency-group");
  const nomeInput = document.getElementById("orc-nome");
  const localInput = document.getElementById("orc-local");
  const descInput = document.getElementById("orc-desc");

  const sumService = document.getElementById("orc-sum-service");
  const sumPrice = document.getElementById("orc-sum-price");
  const sumMode = document.getElementById("orc-sum-mode");
  const sumUrgency = document.getElementById("orc-sum-urgency");
  const previewText = document.getElementById("orc-preview-text");
  const mailtoBtn = document.getElementById("orc-mailto-btn");
  const copyBtn = document.getElementById("orc-copy-btn");
  const detailLink = document.getElementById("orc-detail-link");

  if (!serviceGrid) return;

  const state = {
    slug: "setups-e-automacao-linux",
    name: "Setup Linux & Automação",
    price: "a partir de R$ 249,00",
    presencialOnly: false,
    detailUrl: "../setups-e-automacao-linux/",
    mode: "Remoto (todo o Brasil)",
    urgency: "Flexível (sem pressa)",
    nome: "",
    local: "",
    desc: ""
  };

  const setActiveButton = (container, attr, value) => {
    if (!container) return;
    container.querySelectorAll(`[${attr}]`).forEach((btn) => {
      const active = btn.getAttribute(attr) === value;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-checked", String(active));
    });
  };

  const buildSummaryText = () => {
    const lines = [
      "Olá Tyago! Gostaria de solicitar um orçamento pela Loja:",
      "",
      `• Serviço: ${state.name}`,
      `• Estimativa base: ${state.price}`,
      `• Modalidade: ${state.mode}`,
      `• Prazo / Urgência: ${state.urgency}`
    ];
    if (state.nome) lines.push(`• Nome: ${state.nome}`);
    if (state.local) lines.push(`• Cidade / Bairro: ${state.local}`);
    lines.push("");
    lines.push("Descrição da necessidade:");
    lines.push(state.desc || "(Descreva aqui sua necessidade, modelo do equipamento ou quantidade de pontos)");
    return lines.join("\n");
  };

  const updateSummary = () => {
    if (sumService) sumService.textContent = state.name;
    if (sumPrice) sumPrice.textContent = state.price;
    if (sumMode) sumMode.textContent = state.mode;
    if (sumUrgency) sumUrgency.textContent = state.urgency;

    const body = buildSummaryText();
    if (previewText) previewText.textContent = body;

    if (mailtoBtn) {
      const subject = `Orçamento Loja — ${state.name}`;
      mailtoBtn.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    if (detailLink) {
      detailLink.href = state.detailUrl || "../";
      detailLink.hidden = state.slug === "outro";
    }

    if (modeHint) {
      modeHint.hidden = !state.presencialOnly;
    }

    setActiveButton(serviceGrid, "data-slug", state.slug);
    setActiveButton(modeGroup, "data-mode", state.mode);
    setActiveButton(urgencyGroup, "data-urgency", state.urgency);
  };

  const selectServiceCard = (card, autoMode = true) => {
    if (!card) return;
    state.slug = card.dataset.slug || "outro";
    state.name = card.dataset.name || "Serviço sob consulta";
    state.price = card.dataset.price || "Sob consulta";
    state.presencialOnly = card.dataset.presencialOnly === "1";
    state.detailUrl = card.dataset.detail || "../";

    if (state.presencialOnly) {
      state.mode = "Presencial em Brasília, DF";
    } else if (autoMode && card.dataset.modeDefault) {
      state.mode = card.dataset.modeDefault;
    }
    updateSummary();
  };

  serviceGrid.addEventListener("click", (ev) => {
    const card = ev.target.closest(".orc-card");
    if (!card) return;
    selectServiceCard(card, true);
  });

  modeGroup?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-mode]");
    if (!btn) return;
    const chosen = btn.dataset.mode;
    if (state.presencialOnly && chosen !== "Presencial em Brasília, DF") {
      state.mode = "Presencial em Brasília, DF";
    } else {
      state.mode = chosen;
    }
    updateSummary();
  });

  urgencyGroup?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-urgency]");
    if (!btn) return;
    state.urgency = btn.dataset.urgency || state.urgency;
    updateSummary();
  });

  nomeInput?.addEventListener("input", () => {
    state.nome = nomeInput.value.trim();
    updateSummary();
  });

  localInput?.addEventListener("input", () => {
    state.local = localInput.value.trim();
    updateSummary();
  });

  descInput?.addEventListener("input", () => {
    state.desc = descInput.value.trim();
    updateSummary();
  });

  copyBtn?.addEventListener("click", () => {
    const text = buildSummaryText();
    const markCopied = () => {
      copyBtn.textContent = "Resumo copiado!";
      setTimeout(() => {
        copyBtn.textContent = "Copiar resumo";
      }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied, () => fallbackCopy(text, markCopied));
    } else {
      fallbackCopy(text, markCopied);
    }
  });

  const fallbackCopy = (text, onSuccess) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      if (document.execCommand("copy")) onSuccess();
      document.body.removeChild(ta);
    } catch (_) {}
  };

  // Pre-select service via ?servico=<slug> or ?item=<slug>
  try {
    const params = new URLSearchParams(window.location.search);
    const wanted = (params.get("servico") || params.get("item") || "").trim();
    if (wanted) {
      const match = Array.from(serviceGrid.querySelectorAll(".orc-card")).find(
        (c) => c.dataset.slug === wanted
      );
      if (match) {
        selectServiceCard(match, true);
        return;
      }
    }
  } catch (_) {}

  updateSummary();
})();
