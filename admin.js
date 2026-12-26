(() => {
  "use strict";

  const CFG = window.PORTAL_CONFIG || {};
  const RES_STORAGE_KEY = "faro_digital_resources_v2";
  const SUG_STORAGE_KEY = "faro_digital_suggestions_v1";
  const SESSION_KEY = "faro_studio_session_v2";
  const LOCK_KEY = "faro_studio_lock_v2";

  let resources = [];
  let suggestions = [];
  let sessionHash = "";
  let idleTimer = null;

  const loginScreen = document.getElementById("login-screen");
  const studioShell = document.getElementById("studio-shell");
  const loginForm = document.getElementById("login-form");
  const userInput = document.getElementById("login-user");
  const passInput = document.getElementById("login-pass");
  const loginError = document.getElementById("login-error");
  const loginSubmitBtn = document.getElementById("login-submit-btn");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* =====================================================================
     CRIPTOGRAFÍA SHA-256 + PROTECCIÓN CONTRA FUERZA BRUTA
     ===================================================================== */
  async function computeAuthHash(user, password) {
    const salt = CFG.authSalt || "FaroDigital::JA::v2::9xK4m";
    const payload = `${salt}:${String(user || "").trim().toLowerCase()}:${String(password || "")}`;
    const bytes = new TextEncoder().encode(payload);
    const buf = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function getLockState() {
    try {
      return JSON.parse(localStorage.getItem(LOCK_KEY) || '{"fails":0,"until":0}');
    } catch (_) {
      return { fails: 0, until: 0 };
    }
  }

  function setLockState(state) {
    localStorage.setItem(LOCK_KEY, JSON.stringify(state));
  }

  function checkLockoutUI() {
    const st = getLockState();
    const remain = Math.ceil((st.until - Date.now()) / 1000);
    if (remain > 0) {
      loginSubmitBtn.disabled = true;
      loginError.textContent = `Demasiados intentos. Espera ${remain} s para volver a intentar.`;
      setTimeout(checkLockoutUI, 1000);
      return true;
    }
    loginSubmitBtn.disabled = false;
    return false;
  }

  function resetIdleWatch() {
    clearTimeout(idleTimer);
    const mins = Number(CFG.sessionTimeoutMinutes || 30);
    idleTimer = setTimeout(() => {
      logout("Sesión cerrada por inactividad.");
    }, mins * 60 * 1000);
  }

  function logout(reason) {
    sessionStorage.removeItem(SESSION_KEY);
    sessionHash = "";
    clearTimeout(idleTimer);
    studioShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    passInput.value = "";
    if (reason) loginError.textContent = reason;
    userInput.focus();
  }

  /* =====================================================================
     DATOS & SINCRONIZACIÓN
     ===================================================================== */
  function readLocalResources() {
    try {
      const saved = JSON.parse(localStorage.getItem(RES_STORAGE_KEY) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return (CFG.defaultResources || []).slice();
  }

  function saveLocalResources(list) {
    localStorage.setItem(RES_STORAGE_KEY, JSON.stringify(list));
  }

  function readLocalSuggestions() {
    try {
      const saved = JSON.parse(localStorage.getItem(SUG_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (_) {
      return [];
    }
  }

  async function syncFromCloud() {
    const backend = (CFG.backendUrl || "").trim();
    const syncPill = document.getElementById("sync-status");
    const cloudTxt = document.getElementById("cloud-status-text");

    if (!backend) {
      syncPill.textContent = "● Modo Local";
      syncPill.className = "sync-pill local";
      if (cloudTxt) cloudTxt.textContent = "Modo Local (solo este navegador)";
      resources = readLocalResources();
      suggestions = readLocalSuggestions();
      renderAllViews();
      return;
    }

    syncPill.textContent = "● En la Nube";
    syncPill.className = "sync-pill cloud";
    if (cloudTxt) cloudTxt.textContent = "Conectado a Google Sheets en tiempo real";

    try {
      const h = encodeURIComponent(sessionHash || CFG.adminAuthHash || "");
      const [resR, sugR] = await Promise.all([
        fetch(`${backend}?action=resources`).then((r) => r.json()),
        fetch(`${backend}?action=suggestions&auth=${h}`).then((r) => r.json())
      ]);
      if (resR && resR.ok && Array.isArray(resR.resources) && resR.resources.length > 0) {
        resources = resR.resources;
        saveLocalResources(resources);
      } else {
        resources = readLocalResources();
      }
      suggestions = sugR && sugR.ok && Array.isArray(sugR.suggestions) ? sugR.suggestions : readLocalSuggestions();
    } catch (_) {
      resources = readLocalResources();
      suggestions = readLocalSuggestions();
      showToast("Sin conexión a la nube; mostrando respaldo local.");
    }
    renderAllViews();
  }

  async function postCloud(payload) {
    const backend = (CFG.backendUrl || "").trim();
    if (!backend) return false;
    try {
      const res = await fetch(backend, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...payload, auth: sessionHash || CFG.adminAuthHash })
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  /* =====================================================================
     RENDERIZADO DE VISTAS DEL DASHBOARD
     ===================================================================== */
  function renderAllViews() {
    const total = resources.length;
    const featured = resources.filter((r) => r.featured).length;
    const forSale = resources.filter((r) => r.forSale).length;
    const sugCount = suggestions.length;

    document.getElementById("nav-res-count").textContent = String(total);
    document.getElementById("nav-sug-count").textContent = String(sugCount);
    document.getElementById("kpi-total").textContent = String(total);
    document.getElementById("kpi-featured").textContent = String(featured);
    document.getElementById("kpi-sale").textContent = String(forSale);
    document.getElementById("kpi-sug").textContent = String(sugCount);

    // Barras por categoría
    const cats = (CFG.categories || []).filter((c) => c.id !== "all");
    const barsEl = document.getElementById("category-bars");
    barsEl.innerHTML = cats
      .map((c) => {
        const count = resources.filter((r) => r.category === c.id).length;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
          <div class="bar-row">
            <div class="bar-meta">
              <span>${escapeHtml(c.icon)} ${escapeHtml(c.label)}</span>
              <span>${count} (${pct}%)</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");

    // Pendientes sin enlace
    const missing = resources.filter((r) => !r.url && !r.forSale);
    const missEl = document.getElementById("missing-links-list");
    if (missing.length === 0) {
      missEl.innerHTML = `<p style="color:var(--emerald);font-size:0.86rem;">✓ Todos tus recursos gratuitos ya tienen enlace configurado.</p>`;
    } else {
      missEl.innerHTML = missing
        .map(
          (m) => `
          <div class="mini-row">
            <span>${escapeHtml(m.title)}</span>
            <button type="button" class="btn-mini" data-edit="${escapeHtml(m.id)}">Agregar enlace</button>
          </div>
        `
        )
        .join("");
    }

    renderResourceGrid();
    renderSuggestions();
  }

  function renderResourceGrid() {
    const wrap = document.getElementById("admin-res-grid");
    const q = (document.getElementById("admin-search").value || "").trim().toLowerCase();
    const cat = document.getElementById("admin-cat-filter").value;

    const filtered = resources.filter((r) => {
      if (cat !== "all" && r.category !== cat) return false;
      if (!q) return true;
      return `${r.title} ${r.description} ${r.badge} ${r.price || ""}`.toLowerCase().includes(q);
    });

    if (filtered.length === 0) {
      wrap.innerHTML = `<p style="color:var(--soft);padding:1rem;">No hay recursos que coincidan con este filtro.</p>`;
      return;
    }

    wrap.innerHTML = filtered
      .map(
        (item) => `
        <article class="ares-card">
          <img src="${escapeHtml(item.cover || "assets/images/cover_multimedia.jpg")}" alt="" />
          <div class="ares-info">
            <strong>${escapeHtml(item.title)}</strong>
            <div class="ares-tags">
              <span class="${item.forSale ? "tag-sale" : "tag-free"}">${item.forSale ? `En Venta • ${escapeHtml(item.price || "Consultar")}` : "Gratis"}</span>
              ${!item.url && !item.forSale ? `<span class="tag-warn">Sin enlace</span>` : ""}
            </div>
            <div class="ares-actions">
              <button type="button" class="btn-mini ${item.featured ? "star-on" : ""}" data-star="${escapeHtml(item.id)}" title="Destacar">★</button>
              <button type="button" class="btn-mini" data-edit="${escapeHtml(item.id)}">Editar</button>
              <button type="button" class="btn-mini danger" data-del="${escapeHtml(item.id)}">Borrar</button>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  function renderSuggestions() {
    const wrap = document.getElementById("admin-sug-list");
    if (suggestions.length === 0) {
      wrap.innerHTML = `<p style="color:var(--soft);">Aún no han llegado sugerencias desde el portal.</p>`;
      return;
    }
    wrap.innerHTML = suggestions
      .map(
        (s) => `
        <div class="sug-card">
          <div class="sug-top">
            <strong>${escapeHtml(s.name)}</strong>
            <span>${escapeHtml(s.category)}</span>
          </div>
          <p style="font-size:0.88rem;color:var(--muted);">${escapeHtml(s.detail)}</p>
        </div>
      `
      )
      .join("");
  }

  /* =====================================================================
     MODAL EDITOR CON VISTA PREVIA EN TIEMPO REAL
     ===================================================================== */
  const editorModal = document.getElementById("editor-modal");

  function updateLivePreview() {
    const title = document.getElementById("res-title").value.trim() || "Título del recurso";
    const badge = document.getElementById("res-badge").value.trim() || "Recurso";
    const desc = document.getElementById("res-desc").value.trim() || "Aquí aparecerá la descripción corta del recurso...";
    const customCover = document.getElementById("res-cover-custom").value.trim();
    const presetCover = document.getElementById("res-cover-preset").value;
    const forSale = document.getElementById("res-forsale").checked;
    const featured = document.getElementById("res-featured").checked;
    const price = document.getElementById("res-price").value.trim() || "Consultar precio";
    const btnLabel = document.getElementById("res-url-label").value.trim() || (forSale ? "Comprar / Pedir Info" : "Abrir / Descargar");

    document.getElementById("price-field-wrap").classList.toggle("hidden", !forSale);

    const tagHtml = forSale
      ? `<span class="pv-tag sale">En Venta • ${escapeHtml(price)}</span>`
      : (featured ? `<span class="pv-tag star">★ Destacado</span>` : "");

    document.getElementById("live-card-preview").innerHTML = `
      <div class="pv-card">
        <div class="pv-thumb">
          <img src="${escapeHtml(customCover || presetCover || "assets/images/cover_cantos.jpg")}" alt="" />
          ${tagHtml}
        </div>
        <div class="pv-body">
          <span class="pv-badge">${escapeHtml(badge)}</span>
          <h4>${escapeHtml(title)}</h4>
          <p>${escapeHtml(desc)}</p>
          <span class="pv-btn ${forSale ? "sale" : "free"}">${escapeHtml(btnLabel)} ↗</span>
        </div>
      </div>
    `;
  }

  function openEditor(id) {
    const form = document.getElementById("resource-form");
    form.reset();
    document.getElementById("res-id").value = "";

    if (id) {
      const item = resources.find((r) => r.id === id);
      if (item) {
        document.getElementById("editor-title").textContent = "Editar Recurso";
        document.getElementById("res-id").value = item.id;
        document.getElementById("res-title").value = item.title || "";
        document.getElementById("res-cat").value = item.category || "cantos";
        document.getElementById("res-badge").value = item.badge || "";
        document.getElementById("res-url").value = item.url || "";
        document.getElementById("res-url-label").value = item.urlLabel || "";
        document.getElementById("res-desc").value = item.description || "";
        document.getElementById("res-featured").checked = Boolean(item.featured);
        document.getElementById("res-forsale").checked = Boolean(item.forSale);
        document.getElementById("res-price").value = item.price || "";

        const presets = (CFG.presetCovers || []).map((p) => p.value);
        if (presets.includes(item.cover)) {
          document.getElementById("res-cover-preset").value = item.cover;
          document.getElementById("res-cover-custom").value = "";
        } else {
          document.getElementById("res-cover-custom").value = item.cover || "";
        }
      }
    } else {
      document.getElementById("editor-title").textContent = "Publicar Nuevo Recurso";
    }

    updateLivePreview();
    editorModal.classList.remove("hidden");
  }

  function closeEditor() {
    editorModal.classList.add("hidden");
  }

  function unlock(validHash) {
    sessionHash = validHash;
    sessionStorage.setItem(SESSION_KEY, validHash);
    setLockState({ fails: 0, until: 0 });
    loginScreen.classList.add("hidden");
    studioShell.classList.remove("hidden");
    resetIdleWatch();
    syncFromCloud();
  }

  function setupEvents() {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const k = el.getAttribute("data-bind");
      if (CFG[k]) el.textContent = CFG[k];
    });

    const presetSelect = document.getElementById("res-cover-preset");
    if (presetSelect) {
      presetSelect.innerHTML = (CFG.presetCovers || [])
        .map((p) => `<option value="${escapeHtml(p.value)}">${escapeHtml(p.label)}</option>`)
        .join("");
    }

    // Mostrar/ocultar contraseña
    document.getElementById("toggle-pass-btn").addEventListener("click", () => {
      passInput.type = passInput.type === "password" ? "text" : "password";
    });

    // Login con SHA-256 + protección anti fuerza bruta
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (checkLockoutUI()) return;

      const u = userInput.value.trim();
      const p = passInput.value;
      if (!u || !p) {
        loginError.textContent = "Ingresa tu usuario y contraseña.";
        return;
      }

      const hash = await computeAuthHash(u, p);
      if (hash === String(CFG.adminAuthHash || "").toLowerCase()) {
        loginError.textContent = "";
        unlock(hash);
      } else {
        const st = getLockState();
        st.fails = (st.fails || 0) + 1;
        const max = Number(CFG.maxLoginAttempts || 5);
        if (st.fails >= max) {
          st.until = Date.now() + Number(CFG.lockoutSeconds || 30) * 1000;
          st.fails = 0;
          setLockState(st);
          checkLockoutUI();
        } else {
          setLockState(st);
          loginError.textContent = `Credenciales incorrectas (intento ${st.fails} de ${max}).`;
        }
        passInput.value = "";
        passInput.focus();
      }
    });

    document.getElementById("logout-btn").addEventListener("click", () => logout(""));

    // Navegación Sidebar
    const titles = {
      overview: ["Resumen General", "Control central de tus cantos, apps, juegos y sugerencias"],
      resources: ["Gestor de Recursos", "Publica, edita, destaca o configura precios de venta"],
      suggestions: ["Buzón de Sugerencias", "Ideas solicitadas por jóvenes e iglesias"],
      security: ["Seguridad y Nube", "Credenciales cifradas SHA-256 y estado de Google Sheets"]
    };

    document.querySelectorAll(".side-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const v = btn.getAttribute("data-view");
        document.querySelectorAll(".side-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.querySelectorAll(".view-panel").forEach((p) => p.classList.add("hidden"));
        document.getElementById(`view-${v}`)?.classList.remove("hidden");
        const meta = titles[v] || titles.overview;
        document.getElementById("ws-title").textContent = meta[0];
        document.getElementById("ws-sub").textContent = meta[1];
      });
    });

    document.getElementById("refresh-all-btn").addEventListener("click", () => {
      syncFromCloud();
      showToast("Panel sincronizado");
    });

    document.getElementById("new-resource-btn").addEventListener("click", () => openEditor(null));
    document.getElementById("editor-close").addEventListener("click", closeEditor);
    document.getElementById("editor-cancel").addEventListener("click", closeEditor);
    document.getElementById("editor-backdrop").addEventListener("click", closeEditor);

    document.getElementById("resource-form").addEventListener("input", updateLivePreview);
    document.getElementById("resource-form").addEventListener("change", updateLivePreview);

    document.getElementById("resource-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("res-title").value.trim();
      const description = document.getElementById("res-desc").value.trim();
      if (title.length < 2 || description.length < 5) {
        showToast("Completa el título y la descripción.");
        return;
      }

      const existingId = document.getElementById("res-id").value.trim();
      const customCover = document.getElementById("res-cover-custom").value.trim();
      const presetCover = document.getElementById("res-cover-preset").value;
      const forSale = document.getElementById("res-forsale").checked;

      const record = {
        id: existingId || `res-${Date.now()}`,
        title,
        category: document.getElementById("res-cat").value,
        badge: document.getElementById("res-badge").value.trim() || (forSale ? "Edición Pro" : "Gratis"),
        url: document.getElementById("res-url").value.trim(),
        urlLabel: document.getElementById("res-url-label").value.trim() || (forSale ? "Comprar / Pedir Info" : "Abrir / Descargar"),
        secondaryUrl: "",
        secondaryLabel: "",
        cover: customCover || presetCover,
        description,
        featured: document.getElementById("res-featured").checked,
        forSale,
        price: forSale ? (document.getElementById("res-price").value.trim() || "Consultar precio") : "",
        createdAt: new Date().toISOString()
      };

      const idx = resources.findIndex((r) => r.id === record.id);
      if (idx >= 0) resources[idx] = { ...resources[idx], ...record };
      else resources.unshift(record);

      saveLocalResources(resources);
      renderAllViews();
      closeEditor();
      await postCloud({ action: "upsertResource", resource: record });
      showToast(idx >= 0 ? "Recurso actualizado ✓" : "Recurso publicado ✓");
    });

    document.getElementById("admin-search").addEventListener("input", renderResourceGrid);
    document.getElementById("admin-cat-filter").addEventListener("change", renderResourceGrid);

    document.addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit]");
      if (editBtn) {
        openEditor(editBtn.getAttribute("data-edit"));
        return;
      }
      const starBtn = e.target.closest("[data-star]");
      if (starBtn) {
        const item = resources.find((r) => r.id === starBtn.getAttribute("data-star"));
        if (!item) return;
        item.featured = !item.featured;
        saveLocalResources(resources);
        renderAllViews();
        await postCloud({ action: "upsertResource", resource: item });
        showToast(item.featured ? "Marcado como Destacado ★" : "Quitado de Destacados");
        return;
      }
      const delBtn = e.target.closest("[data-del]");
      if (delBtn) {
        const id = delBtn.getAttribute("data-del");
        if (!confirm("¿Eliminar este recurso del portal?")) return;
        resources = resources.filter((r) => r.id !== id);
        saveLocalResources(resources);
        renderAllViews();
        await postCloud({ action: "deleteResource", id });
        showToast("Recurso eliminado");
      }
    });

    // Generador de nuevo Hash SHA-256
    document.getElementById("hash-gen-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nu = document.getElementById("new-user").value.trim();
      const np = document.getElementById("new-pass").value;
      if (nu.length < 3 || np.length < 8) {
        showToast("Usa un usuario (mín. 3) y contraseña (mín. 8 caracteres).");
        return;
      }
      const h = await computeAuthHash(nu, np);
      document.getElementById("hash-result").textContent = h;
      document.getElementById("hash-output-box").classList.remove("hidden");
      showToast("Hash SHA-256 generado ✓");
    });

    document.getElementById("copy-hash-btn").addEventListener("click", async () => {
      const val = document.getElementById("hash-result").textContent;
      try {
        await navigator.clipboard.writeText(val);
        showToast("Hash copiado al portapapeles ✓");
      } catch (_) {}
    });

    ["pointerdown", "keydown"].forEach((ev) => {
      window.addEventListener(ev, () => {
        if (sessionHash) resetIdleWatch();
      }, { passive: true });
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    checkLockoutUI();
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved && saved === String(CFG.adminAuthHash || "").toLowerCase()) {
      unlock(saved);
    } else {
      userInput.focus();
    }
  });
})();
