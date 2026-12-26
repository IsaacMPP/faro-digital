(() => {
  "use strict";

  const CFG = window.PORTAL_CONFIG || {};
  const RES_STORAGE_KEY = "faro_digital_resources_v2";
  const SUG_STORAGE_KEY = "faro_digital_suggestions_v1";

  let resources = [];
  let activeCategory = "all";
  let activePrice = "all";
  let searchQuery = "";

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2500);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hydrateBrand() {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const k = el.getAttribute("data-bind");
      if (CFG[k]) el.textContent = CFG[k];
    });

    const qWrap = document.getElementById("quick-chips");
    if (qWrap && Array.isArray(CFG.quickSearches)) {
      qWrap.innerHTML = CFG.quickSearches
        .map((term) => `<button type="button" class="q-chip" data-quick="${escapeHtml(term)}">${escapeHtml(term)}</button>`)
        .join("");
    }
  }

  function getCategoryInfo(id) {
    const list = CFG.categories || [];
    return list.find((c) => c.id === id) || { id, label: id, icon: "✦" };
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    const m = String(url).match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return m ? m[1] : null;
  }

  function buildSalesWhatsAppUrl(item) {
    const phone = String(CFG.whatsappSalesNumber || "").replace(/\D/g, "");
    const priceInfo = item.price && item.price !== "Consultar precio" ? ` (${item.price})` : "";
    const msg = `¡Hola! Me interesa adquirir *${item.title}*${priceInfo} que vi en *${CFG.brandName || "Faro Digital"}*. ¿Me podrías dar información para obtenerlo?`;
    const enc = encodeURIComponent(msg);
    return phone ? `https://wa.me/${phone}?text=${enc}` : `https://wa.me/?text=${enc}`;
  }

  function initStars() {
    const canvas = document.getElementById("stars-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let stars = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 640 ? 40 : 75;
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.4 + 0.4,
        a: Math.random() * 0.45 + 0.12,
        p: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.4 ? 198 : 44
      }));
    }

    function draw(ts) {
      ctx.clearRect(0, 0, w, h);
      const sy = (window.scrollY || 0) * 0.06;
      for (const s of stars) {
        const y = ((s.y - sy) % h + h) % h;
        const tw = 0.55 + 0.45 * Math.sin(ts * 0.0015 + s.p);
        ctx.fillStyle = `hsla(${s.hue}, 90%, 82%, ${(s.a * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    requestAnimationFrame(draw);
  }

  function readLocalResources() {
    try {
      const saved = JSON.parse(localStorage.getItem(RES_STORAGE_KEY) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return (CFG.defaultResources || []).slice();
  }

  async function loadResources() {
    resources = readLocalResources();
    renderEverything();

    const backend = (CFG.backendUrl || "").trim();
    if (!backend) return;
    try {
      const res = await fetch(`${backend}?action=resources`);
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.resources) && data.resources.length > 0) {
        resources = data.resources;
        localStorage.setItem(RES_STORAGE_KEY, JSON.stringify(resources));
        renderEverything();
      }
    } catch (_) {}
  }

  function renderHeroSpotlight() {
    const box = document.getElementById("hero-spotlight");
    if (!box) return;
    const star = resources.find((r) => r.forSale) || resources.find((r) => r.featured) || resources[0];
    if (!star) return;

    const isForSale = Boolean(star.forSale);
    const ctaHref = isForSale ? (star.url || buildSalesWhatsAppUrl(star)) : (star.url || "#catalogo");
    const ctaClass = isForSale ? "btn-card-sale" : "btn-card-main";
    const ctaLabel = star.urlLabel || (isForSale ? "Comprar / Pedir Info" : "Abrir Recurso");
    const pill = isForSale ? `★ Destacado • ${star.price || "En Venta"}` : "★ Recurso Destacado";

    box.innerHTML = `
      <div class="spotlight-inner">
        <div class="spotlight-thumb" data-open="${escapeHtml(star.id)}">
          <span class="spotlight-pill">${escapeHtml(pill)}</span>
          <img src="${escapeHtml(star.cover || "assets/images/cover_juegos.jpg")}" alt="${escapeHtml(star.title)}" />
        </div>
        <div class="spotlight-body">
          <div class="spotlight-kicker">${escapeHtml(star.badge || "Recomendado")}</div>
          <h2>${escapeHtml(star.title)}</h2>
          <p>${escapeHtml(star.description)}</p>
          <div class="res-actions">
            <a class="${ctaClass}" href="${escapeHtml(ctaHref)}" ${ctaHref.startsWith("http") ? 'target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(ctaLabel)} ↗</a>
            <button type="button" class="btn-icon-sq" data-open="${escapeHtml(star.id)}" title="Vista previa" aria-label="Vista previa">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function buildCardHtml(item) {
    const cat = getCategoryInfo(item.category);
    const hasUrl = Boolean((item.url || "").trim());
    const isForSale = Boolean(item.forSale);
    const cover = item.cover || "assets/images/cover_multimedia.jpg";
    const btnLabel = item.urlLabel || (isForSale ? "Comprar / Pedir Info" : "Abrir / Descargar");
    const priceTag = isForSale ? (item.price ? `En Venta • ${item.price}` : "En Venta") : "";

    let mainAction = "";
    if (isForSale) {
      const targetHref = hasUrl ? item.url : buildSalesWhatsAppUrl(item);
      mainAction = `<a class="btn-card-sale" href="${escapeHtml(targetHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(btnLabel)} ↗</a>`;
    } else if (hasUrl) {
      mainAction = `<a class="btn-card-main" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(btnLabel)} ↗</a>`;
    } else {
      mainAction = `<button type="button" class="btn-card-soon" data-open="${escapeHtml(item.id)}">Ver detalles</button>`;
    }

    return `
      <article class="res-card" data-id="${escapeHtml(item.id)}">
        <div class="res-thumb" data-open="${escapeHtml(item.id)}">
          <img src="${escapeHtml(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <div class="res-thumb-grad"></div>
          ${
            isForSale
              ? `<span class="res-sale-tag">${escapeHtml(priceTag)}</span>`
              : (item.featured ? `<span class="res-star-tag">★ Destacado</span>` : "")
          }
          <span class="res-cat-tag">${escapeHtml(cat.icon)} ${escapeHtml(cat.label)}</span>
        </div>
        <div class="res-body">
          <span class="res-badge-line">${escapeHtml(item.badge || (isForSale ? "Edición Pro" : "Gratis"))}</span>
          <h3 class="res-title" data-open="${escapeHtml(item.id)}">${escapeHtml(item.title)}</h3>
          <p class="res-desc">${escapeHtml(item.description)}</p>
          <div class="res-actions">
            ${mainAction}
            <button type="button" class="btn-icon-sq" data-open="${escapeHtml(item.id)}" title="Ver detalles" aria-label="Ver detalles">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
            <button type="button" class="btn-icon-sq" data-share="${escapeHtml(item.id)}" title="Compartir por WhatsApp" aria-label="Compartir">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
              </svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderTabs() {
    const wrap = document.getElementById("category-tabs");
    if (!wrap) return;
    const cats = CFG.categories || [];
    wrap.innerHTML = cats
      .map((c) => {
        const count = c.id === "all" ? resources.length : resources.filter((r) => r.category === c.id).length;
        return `
          <button type="button" class="cat-tab ${activeCategory === c.id ? "active" : ""}" data-cat="${escapeHtml(c.id)}">
            <span>${escapeHtml(c.icon)} ${escapeHtml(c.label)}</span>
            <span class="tab-count">${count}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderFeatured() {
    const grid = document.getElementById("featured-bento");
    const section = document.getElementById("destacados");
    if (!grid || !section) return;
    const feat = resources.filter((r) => r.featured).slice(0, 3);
    if (feat.length === 0) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");
    grid.innerHTML = feat.map(buildCardHtml).join("");
  }

  function renderCatalog() {
    const grid = document.getElementById("catalog-grid");
    const empty = document.getElementById("empty-catalog");
    const countEl = document.getElementById("results-count");
    if (!grid) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = resources.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (activePrice === "free" && item.forSale) return false;
      if (activePrice === "sale" && !item.forSale) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.description} ${item.badge} ${item.category} ${item.price || ""}`.toLowerCase();
      return hay.includes(q);
    });

    if (countEl) countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "recurso" : "recursos"}`;

    if (filtered.length === 0) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
    } else {
      empty.classList.add("hidden");
      grid.innerHTML = filtered.map(buildCardHtml).join("");
    }
  }

  function renderEverything() {
    const statTotal = document.getElementById("stat-total");
    if (statTotal) statTotal.textContent = String(resources.length);
    renderHeroSpotlight();
    renderTabs();
    renderFeatured();
    renderCatalog();
  }

  /* =====================================================================
     MODAL DE DETALLE
     ===================================================================== */
  const modal = document.getElementById("resource-modal");
  const modalMedia = document.getElementById("modal-media");
  const modalCat = document.getElementById("modal-cat");
  const modalBadge = document.getElementById("modal-badge");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-desc");
  const modalActions = document.getElementById("modal-actions");

  function openModal(id) {
    const item = resources.find((r) => r.id === id);
    if (!item || !modal) return;
    const cat = getCategoryInfo(item.category);
    const ytId = extractYouTubeId(item.url);

    if (ytId) {
      modalMedia.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytId}" title="${escapeHtml(item.title)}" allowfullscreen></iframe>`;
    } else {
      modalMedia.innerHTML = `<img src="${escapeHtml(item.cover || "assets/images/cover_multimedia.jpg")}" alt="${escapeHtml(item.title)}" />`;
    }

    modalCat.textContent = `${cat.icon} ${cat.label}`;
    modalBadge.textContent = item.forSale ? `En Venta • ${item.price || "Consultar"}` : (item.badge || "Gratis");
    modalTitle.textContent = item.title;
    modalDesc.textContent = item.description;

    const actions = [];
    if (item.forSale) {
      const buyHref = item.url || buildSalesWhatsAppUrl(item);
      actions.push(
        `<a class="btn-card-sale" href="${escapeHtml(buyHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.urlLabel || "Comprar / Pedir Info por WhatsApp")} ↗</a>`
      );
    } else if (item.url) {
      actions.push(
        `<a class="btn-card-main" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.urlLabel || "Abrir / Descargar")} ↗</a>`
      );
    } else {
      actions.push(`<span class="btn-outline">Enlace de descarga disponible próximamente</span>`);
    }

    if (item.secondaryUrl) {
      actions.push(
        `<a class="btn-outline" href="${escapeHtml(item.secondaryUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.secondaryLabel || "Recurso adicional")} ↗</a>`
      );
    }
    actions.push(
      `<button type="button" class="btn-outline" data-share="${escapeHtml(item.id)}">Compartir por WhatsApp</button>`
    );

    modalActions.innerHTML = actions.join("");
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.add("hidden");
    modalMedia.innerHTML = "";
    document.body.style.overflow = "";
  }

  function shareResource(id) {
    const item = resources.find((r) => r.id === id);
    if (!item) return;
    const targetUrl = item.url || window.location.href;
    const text = `Mira este recurso en *${CFG.brandName || "Faro Digital"}*:\n\n✨ *${item.title}*\n${item.description}\n\n🔗 ${targetUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  function setupSuggestForm() {
    const form = document.getElementById("suggest-form");
    const feedback = document.getElementById("sug-feedback");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("sug-name").value.trim();
      const category = document.getElementById("sug-cat").value;
      const detail = document.getElementById("sug-detail").value.trim();
      if (name.length < 2 || detail.length < 5) {
        feedback.textContent = "Por favor escribe tu nombre/iglesia y qué recurso necesitas.";
        return;
      }

      const record = {
        id: `sug-${Date.now()}`,
        name,
        category,
        detail,
        createdAt: new Date().toISOString()
      };

      try {
        const list = JSON.parse(localStorage.getItem(SUG_STORAGE_KEY) || "[]");
        list.unshift(record);
        localStorage.setItem(SUG_STORAGE_KEY, JSON.stringify(list));
      } catch (_) {}

      const backend = (CFG.backendUrl || "").trim();
      if (backend) {
        try {
          await fetch(backend, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "suggest", suggestion: record })
          });
        } catch (_) {}
      }

      form.reset();
      feedback.textContent = "¡Gracias! Tu sugerencia fue enviada al equipo de Faro Digital.";
      showToast("Sugerencia enviada ✓");
    });
  }

  function setupEvents() {
    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
      if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 24);
    }, { passive: true });

    // Spotlight cursor en tarjetas y tilt 3D en tarjeta Hero
    const spotlightCard = document.getElementById("hero-spotlight");
    if (spotlightCard) {
      spotlightCard.addEventListener("pointermove", (e) => {
        const r = spotlightCard.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        spotlightCard.style.transform = `rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
      });
      spotlightCard.addEventListener("pointerleave", () => {
        spotlightCard.style.transform = "";
      });
    }

    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".res-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    }, { passive: true });

    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("clear-search-btn");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value;
        clearBtn.classList.toggle("hidden", !searchQuery);
        renderCatalog();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        searchInput.value = "";
        searchQuery = "";
        clearBtn.classList.add("hidden");
        renderCatalog();
        searchInput.focus();
      });
    }

    // Atajo Ctrl+K para buscar rápido
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInput?.focus();
      }
      if (e.key === "Escape") closeModal();
    });

    document.getElementById("quick-chips")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick]");
      if (!chip || !searchInput) return;
      searchInput.value = chip.getAttribute("data-quick");
      searchQuery = searchInput.value;
      clearBtn?.classList.remove("hidden");
      renderCatalog();
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("category-tabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      activeCategory = btn.getAttribute("data-cat") || "all";
      renderTabs();
      renderCatalog();
    });

    document.querySelectorAll(".pf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".pf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activePrice = btn.getAttribute("data-price") || "all";
        renderCatalog();
      });
    });

    document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
      activeCategory = "all";
      activePrice = "all";
      searchQuery = "";
      if (searchInput) searchInput.value = "";
      clearBtn?.classList.add("hidden");
      document.querySelectorAll(".pf-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-price") === "all"));
      renderTabs();
      renderCatalog();
    });

    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open]");
      if (openBtn) {
        openModal(openBtn.getAttribute("data-open"));
        return;
      }
      const shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        shareResource(shareBtn.getAttribute("data-share"));
      }
    });

    document.getElementById("modal-close")?.addEventListener("click", closeModal);
    document.getElementById("modal-backdrop")?.addEventListener("click", closeModal);
  }

  window.addEventListener("DOMContentLoaded", () => {
    hydrateBrand();
    initStars();
    setupEvents();
    setupSuggestForm();
    loadResources();
  });
})();
