(() => {
  "use strict";

  const FRONTS = [
    {
      key: "Cursos",
      desc: "Trilhas práticas e e-books para dominar Linux e rotina offline.",
      image: "assets/curso-linux-automacao.png",
      alt: "Frente Cursos — treinamentos e e-books técnicos"
    },
    {
      key: "Sites",
      desc: "Templates estáticos rápidos com tema claro/escuro prontos para publicar.",
      image: "assets/template-portal-estatico.png",
      alt: "Frente Sites — templates web estáticos"
    },
    {
      key: "Produtos",
      desc: "Scripts de automação e utilitários web 100% offline.",
      image: "assets/kit-utilitarios-offline.png",
      alt: "Frente Produtos — scripts e softwares locais"
    },
    {
      key: "Objetos",
      desc: "Periféricos testados e kits de organização para estação de trabalho.",
      image: "assets/curadoria-setup-dev.png",
      alt: "Frente Objetos — curadoria de periféricos e mesa"
    },
    {
      key: "Serviços",
      desc: "Setup Linux, câmeras Wi-Fi/CFTV, limpeza de PC e elétrica básica em Brasília-DF.",
      image: "assets/servico-setup-linux.png",
      alt: "Frente Serviços — setup Linux e serviços presenciais em Brasília-DF"
    }
  ];

  const state = {
    items: [],
    front: "Todos",
    origin: "todos",
    sort: "relevancia",
    query: ""
  };

  const els = {
    searchForm: document.getElementById("loja-search-form"),
    searchInput: document.getElementById("loja-busca"),
    searchClear: document.getElementById("loja-busca-limpar"),
    quickFronts: document.getElementById("loja-quick-fronts"),
    carousel: document.getElementById("loja-carrossel"),
    carouselTrack: document.getElementById("loja-carousel-track"),
    carouselPrev: document.getElementById("loja-carousel-prev"),
    carouselNext: document.getElementById("loja-carousel-next"),
    carouselDots: document.getElementById("loja-carousel-dots"),
    catGrid: document.getElementById("loja-cat-grid"),
    destaquesGrid: document.getElementById("loja-destaques-grid"),
    frontFilters: document.getElementById("loja-front-filters"),
    originFilters: document.getElementById("loja-origin-filters"),
    sortSelect: document.getElementById("loja-ordenar"),
    counter: document.getElementById("loja-contador"),
    clearBtn: document.getElementById("loja-limpar-filtros"),
    grid: document.getElementById("loja-grid"),
    catalogoSec: document.getElementById("catalogo")
  };

  const normalizeText = (str) =>
    String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const escapeHtml = (str) =>
    String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const scrollToCatalog = () => {
    if (!els.catalogoSec) return;
    els.catalogoSec.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* ------------------------------------------------------------------------
     Giant Carousel (5 slides — 1 per front, 8000ms auto, pause on interact)
     ------------------------------------------------------------------------ */
  const carousel = {
    slides: [],
    index: 0,
    timer: null,
    pausedHover: false,
    pausedFocus: false,
    pausedManual: false,
    manualResumeTimer: null,
    intervalMs: 8000,

    prefersReducedMotion() {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    },

    build(items) {
      const picked = FRONTS.map((f) => {
        return (
          items.find((i) => i.frente === f.key && i.carrossel) ||
          items.find((i) => i.frente === f.key)
        );
      }).filter(Boolean);

      this.slides = picked;
      this.index = 0;

      if (!els.carouselTrack || !picked.length) return;

      els.carouselTrack.innerHTML = picked
        .map((item, idx) => {
          const isAff = item.tipo === "afiliado";
          const originBadgeClass = isAff ? "loja-badge--aff" : "loja-badge--own";
          const headingTag = idx === 0 ? "h1" : "h2";
          const firstBenefit = Array.isArray(item.beneficios) && item.beneficios[0] ? item.beneficios[0] : item.resumo;
          return `
            <article class="loja-slide" aria-label="Slide ${idx + 1} de ${picked.length}: ${escapeHtml(item.frente)}">
              <div class="loja-slide-media">
                <img src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.alt || item.nome)}" width="1280" height="720" loading="${idx === 0 ? "eager" : "lazy"}">
              </div>
              <div class="loja-slide-body">
                <div class="loja-slide-badges">
                  <span class="loja-badge loja-badge--feat">${escapeHtml(item.frente)}</span>
                  <span class="loja-badge ${originBadgeClass}">${escapeHtml(item.origem_label || (isAff ? "Afiliado" : "Próprio"))}</span>
                </div>
                <${headingTag} class="loja-slide-title">${escapeHtml(item.titulo_curto || item.nome)}</${headingTag}>
                <p class="loja-slide-desc">${escapeHtml(firstBenefit)}</p>
                <div class="loja-slide-price-wrap">
                  <span class="loja-slide-price">${escapeHtml(item.preco)}</span>
                  <span class="loja-slide-installment">${escapeHtml(item.parcelamento || "")}</span>
                </div>
                <div class="loja-slide-actions">
                  <a class="loja-btn loja-btn--primary" href="${escapeHtml(item.url)}">Ver detalhes</a>
                  <a class="loja-btn loja-btn--secondary" href="${escapeHtml(item.contato_url || "../contato/")}">${escapeHtml(item.cta_primario || "Solicitar")}</a>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      if (els.carouselDots) {
        els.carouselDots.innerHTML = picked
          .map(
            (item, idx) =>
              `<button type="button" class="loja-carousel-dot${idx === 0 ? " is-active" : ""}" data-slide="${idx}" role="tab" aria-selected="${idx === 0}" aria-label="Ir para ${escapeHtml(item.frente)}: ${escapeHtml(item.titulo_curto || item.nome)}"></button>`
          )
          .join("");
      }

      this.update();
      this.bindEvents();
      this.start();
    },

    goTo(nextIndex, isManual = false) {
      if (!this.slides.length) return;
      const total = this.slides.length;
      this.index = ((nextIndex % total) + total) % total;
      this.update();

      if (isManual) {
        this.pausedManual = true;
        this.stop();
        clearTimeout(this.manualResumeTimer);
        this.manualResumeTimer = setTimeout(() => {
          this.pausedManual = false;
          this.start();
        }, 16000);
      }
    },

    update() {
      if (els.carouselTrack) {
        els.carouselTrack.style.transform = `translateX(-${this.index * 100}%)`;
      }
      if (els.carouselDots) {
        els.carouselDots.querySelectorAll(".loja-carousel-dot").forEach((dot, i) => {
          const active = i === this.index;
          dot.classList.toggle("is-active", active);
          dot.setAttribute("aria-selected", String(active));
        });
      }
    },

    stop() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    },

    start() {
      this.stop();
      if (this.slides.length <= 1 || this.prefersReducedMotion()) return;
      if (this.pausedHover || this.pausedFocus || this.pausedManual) return;
      this.timer = setInterval(() => {
        if (!this.pausedHover && !this.pausedFocus && !this.pausedManual && !document.hidden) {
          this.goTo(this.index + 1, false);
        }
      }, this.intervalMs);
    },

    bindEvents() {
      if (!els.carousel || els.carousel.dataset.bound === "1") return;
      els.carousel.dataset.bound = "1";

      els.carouselPrev?.addEventListener("click", () => this.goTo(this.index - 1, true));
      els.carouselNext?.addEventListener("click", () => this.goTo(this.index + 1, true));

      els.carouselDots?.addEventListener("click", (ev) => {
        const dot = ev.target.closest(".loja-carousel-dot");
        if (!dot) return;
        const target = Number(dot.dataset.slide);
        if (!Number.isNaN(target)) this.goTo(target, true);
      });

      els.carousel.addEventListener("mouseenter", () => {
        this.pausedHover = true;
        this.stop();
      });
      els.carousel.addEventListener("mouseleave", () => {
        this.pausedHover = false;
        this.start();
      });
      els.carousel.addEventListener("focusin", () => {
        this.pausedFocus = true;
        this.stop();
      });
      els.carousel.addEventListener("focusout", (ev) => {
        if (!els.carousel.contains(ev.relatedTarget)) {
          this.pausedFocus = false;
          this.start();
        }
      });

      let touchStartX = 0;
      els.carousel.addEventListener(
        "touchstart",
        (ev) => {
          this.pausedHover = true;
          this.stop();
          touchStartX = ev.touches[0]?.clientX || 0;
        },
        { passive: true }
      );
      els.carousel.addEventListener(
        "touchend",
        (ev) => {
          const endX = ev.changedTouches[0]?.clientX || 0;
          const delta = endX - touchStartX;
          if (Math.abs(delta) > 45) {
            this.goTo(delta < 0 ? this.index + 1 : this.index - 1, true);
          }
          this.pausedHover = false;
          this.start();
        },
        { passive: true }
      );
    }
  };

  /* ------------------------------------------------------------------------
     Category Cards (5 Fronts with real images & dynamic counts)
     ------------------------------------------------------------------------ */
  const renderCategories = () => {
    if (!els.catGrid) return;
    els.catGrid.innerHTML = FRONTS.map((f) => {
      const count = state.items.filter((i) => i.frente === f.key).length;
      const countLabel = count === 1 ? "1 item" : `${count} itens`;
      const active = state.front === f.key;
      return `
        <button type="button" class="loja-cat-card${active ? " is-active" : ""}" data-front="${escapeHtml(f.key)}" aria-pressed="${active}">
          <img class="loja-cat-thumb" src="${escapeHtml(f.image)}" alt="${escapeHtml(f.alt)}" width="1280" height="720" loading="lazy">
          <div class="loja-cat-info">
            <div class="loja-cat-top">
              <span class="loja-cat-name">${escapeHtml(f.key)}</span>
              <span class="loja-cat-count">${countLabel}</span>
            </div>
            <p class="loja-cat-desc">${escapeHtml(f.desc)}</p>
          </div>
        </button>
      `;
    }).join("");
  };

  /* ------------------------------------------------------------------------
     Featured Offers (Ofertas em destaque)
     ------------------------------------------------------------------------ */
  const renderFeatured = () => {
    if (!els.destaquesGrid) return;
    const featured = state.items.filter((i) => i.destaque).slice(0, 4);
    els.destaquesGrid.innerHTML = featured
      .map((item) => {
        const isAff = item.tipo === "afiliado";
        const benefit = Array.isArray(item.beneficios) && item.beneficios[0] ? item.beneficios[0] : item.resumo;
        return `
          <article class="loja-card">
            <a class="loja-card-media-link" href="${escapeHtml(item.url)}">
              <img class="loja-card-media" src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.alt || item.nome)}" width="1280" height="720" loading="lazy">
            </a>
            <div class="loja-card-body">
              <div class="loja-card-badges">
                <span class="loja-badge loja-badge--feat">${escapeHtml(item.badge_destaque || "Destaque")}</span>
                <span class="loja-badge ${isAff ? "loja-badge--aff" : "loja-badge--own"}">${escapeHtml(item.frente)}</span>
              </div>
              <h3 class="loja-card-title"><a href="${escapeHtml(item.url)}">${escapeHtml(item.nome)}</a></h3>
              <p class="loja-card-desc">${escapeHtml(benefit)}</p>
              <div class="loja-card-price-block">
                <span class="loja-card-price">${escapeHtml(item.preco)}</span>
                <span class="loja-card-installment">${escapeHtml(item.parcelamento || "")}</span>
                <div class="loja-card-actions loja-card-actions--single">
                  <a class="loja-btn loja-btn--primary loja-btn--sm" href="${escapeHtml(item.url)}">Ver detalhes</a>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  };

  /* ------------------------------------------------------------------------
     Unified Catalog Grid (#catalogo)
     ------------------------------------------------------------------------ */
  const matchesFilter = (item) => {
    if (state.front !== "Todos" && item.frente !== state.front) return false;
    if (state.origin !== "todos" && item.tipo !== state.origin) return false;
    if (state.query) {
      const q = normalizeText(state.query);
      const haystack = normalizeText(
        [
          item.nome,
          item.titulo_curto,
          item.frente,
          item.categoria,
          item.origem_label,
          item.resumo,
          item.entrega,
          item.preco,
          ...(Array.isArray(item.beneficios) ? item.beneficios : [])
        ].join(" ")
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  };

  const sortItems = (list) => {
    const copy = list.slice();
    if (state.sort === "menor-preco") {
      copy.sort((a, b) => (Number(a.preco_num) || 0) - (Number(b.preco_num) || 0));
    } else if (state.sort === "maior-preco") {
      copy.sort((a, b) => (Number(b.preco_num) || 0) - (Number(a.preco_num) || 0));
    } else {
      copy.sort((a, b) => (Number(a.ordem) || 99) - (Number(b.ordem) || 99));
    }
    return copy;
  };

  const renderCatalogCard = (item) => {
    const isAff = item.tipo === "afiliado";
    const originClass = isAff ? "loja-badge--aff" : "loja-badge--own";
    const originText = isAff ? "Afiliado" : "Próprio";
    const secondaryCta = item.cta_primario || (isAff ? "Ver oferta" : "Solicitar");
    const contactHref = item.contato_url || `../contato/?item=${encodeURIComponent(item.slug)}`;
    const sla = item.canal_sla || "E-mail / página Contato · resposta em até 1 dia útil";

    return `
      <article class="loja-card">
        <a class="loja-card-media-link" href="${escapeHtml(item.url)}">
          <img class="loja-card-media" src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.alt || item.nome)}" width="1280" height="720" loading="lazy">
        </a>
        <div class="loja-card-body">
          <div class="loja-card-badges">
            <span class="loja-badge loja-badge--neutral">${escapeHtml(item.frente)}</span>
            <span class="loja-badge ${originClass}">${originText}</span>
          </div>
          <h3 class="loja-card-title"><a href="${escapeHtml(item.url)}">${escapeHtml(item.nome)}</a></h3>
          <p class="loja-card-desc">${escapeHtml(item.resumo)}</p>
          <p class="loja-card-delivery"><strong>Entrega:</strong> ${escapeHtml(item.entrega)}</p>
          <div class="loja-card-price-block">
            <span class="loja-card-price">${escapeHtml(item.preco)}</span>
            <span class="loja-card-installment">${escapeHtml(item.parcelamento || "")}</span>
            <div class="loja-card-actions">
              <a class="loja-btn loja-btn--primary loja-btn--sm" href="${escapeHtml(item.url)}">Ver detalhes</a>
              <a class="loja-btn loja-btn--secondary loja-btn--sm" href="${escapeHtml(contactHref)}">${escapeHtml(secondaryCta)}</a>
            </div>
            <p class="loja-card-sla">${escapeHtml(sla)}</p>
          </div>
        </div>
      </article>
    `;
  };

  const syncControls = () => {
    const syncFrontButtons = (container) => {
      if (!container) return;
      container.querySelectorAll("[data-front]").forEach((btn) => {
        const active = btn.dataset.front === state.front;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    };

    syncFrontButtons(els.quickFronts);
    syncFrontButtons(els.frontFilters);
    syncFrontButtons(els.catGrid);

    if (els.originFilters) {
      els.originFilters.querySelectorAll("[data-origin]").forEach((btn) => {
        const active = btn.dataset.origin === state.origin;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    if (els.sortSelect && els.sortSelect.value !== state.sort) {
      els.sortSelect.value = state.sort;
    }

    if (els.searchClear) {
      els.searchClear.hidden = !state.query;
    }

    const hasActiveFilter =
      state.front !== "Todos" ||
      state.origin !== "todos" ||
      state.sort !== "relevancia" ||
      Boolean(state.query);

    if (els.clearBtn) {
      els.clearBtn.hidden = !hasActiveFilter;
    }
  };

  const renderCatalog = () => {
    const filtered = sortItems(state.items.filter(matchesFilter));
    const total = state.items.length;

    if (els.counter) {
      const filtersDesc = [];
      if (state.front !== "Todos") filtersDesc.push(`Frente: ${state.front}`);
      if (state.origin === "proprio") filtersDesc.push("Origem: Próprios");
      if (state.origin === "afiliado") filtersDesc.push("Origem: Afiliados");
      if (state.query) filtersDesc.push(`Busca: "${state.query}"`);
      const suffix = filtersDesc.length ? ` · ${filtersDesc.join(" · ")}` : "";
      els.counter.innerHTML = `Exibindo <strong>${filtered.length}</strong> de <strong>${total}</strong> itens${escapeHtml(suffix)}`;
    }

    if (els.grid) {
      if (filtered.length) {
        els.grid.innerHTML = filtered.map(renderCatalogCard).join("");
      } else {
        els.grid.innerHTML = `
          <div class="loja-empty">
            <h3>Nenhum item encontrado para esta combinação</h3>
            <p>Tente outro termo na busca ou remova os filtros ativos para ver todo o catálogo.</p>
            <button type="button" class="loja-btn loja-btn--primary" id="loja-empty-reset">Limpar filtros</button>
          </div>
        `;
        document.getElementById("loja-empty-reset")?.addEventListener("click", resetFilters);
      }
    }

    syncControls();
  };

  const resetFilters = () => {
    state.front = "Todos";
    state.origin = "todos";
    state.sort = "relevancia";
    state.query = "";
    if (els.searchInput) els.searchInput.value = "";
    renderCatalog();
  };

  const bindInteractions = () => {
    els.searchForm?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      state.query = (els.searchInput?.value || "").trim();
      renderCatalog();
      scrollToCatalog();
    });

    els.searchInput?.addEventListener("input", () => {
      state.query = els.searchInput.value.trim();
      renderCatalog();
    });

    els.searchClear?.addEventListener("click", () => {
      if (els.searchInput) {
        els.searchInput.value = "";
        els.searchInput.focus();
      }
      state.query = "";
      renderCatalog();
    });

    els.quickFronts?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-front]");
      if (!btn) return;
      state.front = btn.dataset.front || "Todos";
      renderCatalog();
      scrollToCatalog();
    });

    els.catGrid?.addEventListener("click", (ev) => {
      const card = ev.target.closest("[data-front]");
      if (!card) return;
      state.front = card.dataset.front || "Todos";
      renderCatalog();
      scrollToCatalog();
    });

    els.frontFilters?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-front]");
      if (!btn) return;
      state.front = btn.dataset.front || "Todos";
      renderCatalog();
    });

    els.originFilters?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-origin]");
      if (!btn) return;
      state.origin = btn.dataset.origin || "todos";
      renderCatalog();
    });

    els.sortSelect?.addEventListener("change", () => {
      state.sort = els.sortSelect.value || "relevancia";
      renderCatalog();
    });

    els.clearBtn?.addEventListener("click", resetFilters);

    document.getElementById("loja-ver-servicos-btn")?.addEventListener("click", (ev) => {
      ev.preventDefault();
      state.front = "Serviços";
      state.origin = "todos";
      renderCatalog();
      scrollToCatalog();
    });
  };

  const init = async () => {
    bindInteractions();
    try {
      const res = await fetch("data/produtos.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.items = Array.isArray(data) ? data : (data.items || data.produtos || []);
    } catch (err) {
      console.error("Loja: erro ao carregar catálogo", err);
      if (els.counter) {
        els.counter.textContent = "Não foi possível carregar o catálogo no momento.";
      }
      return;
    }

    carousel.build(state.items);
    renderCategories();
    renderFeatured();
    renderCatalog();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
