(() => {
  "use strict";

  const CFG = window.PORTAL_CONFIG || {};
  const RES_STORAGE_KEY = "faro_digital_resources_v2";
  const SUG_STORAGE_KEY = "faro_digital_suggestions_v1";
  const SESSION_KEY = "faro_digital_admin_ok";

  let resources = [];
  let suggestions = [];

  const pinScreen = document.getElementById("pin-screen");
  const adminApp = document.getElementById("admin-app");
  const pinForm = document.getElementById("pin-form");
  const pinInput = document.getElementById("pin-input");
  const pinError = document.getElementById("pin-error");
  const syncBadge = document.getElementById("sync-badge");
  const cloudNotice = document.getElementById("cloud-notice");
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

  function hydrate() {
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
  }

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
    if (!backend) {
      syncBadge.textContent = "Modo Local";
      syncBadge.className = "sync-badge sync-local";
      cloudNotice.classList.remove("hidden");
      resources = readLocalResources();
      suggestions = readLocalSuggestions();
      renderLists();
      return;
    }

    syncBadge.textContent = "Conectado en la Nube";
    syncBadge.className = "sync-badge sync-cloud";
    cloudNotice.classList.add("hidden");

    try {
      const pin = encodeURIComponent(CFG.adminPin || "2027");
      const [resR, sugR] = await Promise.all([
        fetch(`${backend}?action=resources`).then((r) => r.json()),
        fetch(`${backend}?action=suggestions&pin=${pin}`).then((r) => r.json())
      ]);
      if (resR && resR.ok && Array.isArray(resR.resources)) {
        resources = resR.resources.length > 0 ? resR.resources : readLocalResources();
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

    renderLists();
  }

  async function postCloud(payload) {
    const backend = (CFG.backendUrl || "").trim();
    if (!backend) return false;
    try {
      const res = await fetch(backend, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...payload, pin: CFG.adminPin || "2027" })
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  function renderLists() {
    document.getElementById("count-res").textContent = String(resources.length);
    document.getElementById("count-sug").textContent = String(suggestions.length);

    const resWrap = document.getElementById("admin-res-list");
    if (resources.length === 0) {
      resWrap.innerHTML = `<p style="color:var(--muted);padding:1rem;">Aún no hay recursos publicados.</p>`;
    } else {
      resWrap.innerHTML = resources
        .map(
          (item) => `
          <div class="admin-item">
            <img src="${escapeHtml(item.cover || "assets/images/cover_multimedia.jpg")}" alt="" />
            <div class="admin-item-info">
              <strong>${escapeHtml(item.title)}</strong>
              <span class="admin-item-meta">${escapeHtml(item.category.toUpperCase())} • ${escapeHtml(item.badge || "Gratis")}</span>
              <span class="admin-item-url">${item.url ? escapeHtml(item.url) : "Sin enlace aún (haz clic en Editar para pegar Drive/YouTube)"}</span>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="btn-mini ${item.featured ? "star-on" : ""}" data-star="${escapeHtml(item.id)}" title="Destacar">★</button>
              <button type="button" class="btn-mini" data-edit="${escapeHtml(item.id)}">Editar</button>
              <button type="button" class="btn-mini danger" data-del="${escapeHtml(item.id)}">Borrar</button>
            </div>
          </div>
        `
        )
        .join("");
    }

    const sugWrap = document.getElementById("admin-sug-list");
    if (suggestions.length === 0) {
      sugWrap.innerHTML = `<p style="color:var(--muted);padding:1rem;">Todavía no han llegado sugerencias de los jóvenes.</p>`;
    } else {
      sugWrap.innerHTML = suggestions
        .map(
          (s) => `
          <div class="sug-item">
            <div class="sug-item-top">
              <strong>${escapeHtml(s.name)}</strong>
              <span>${escapeHtml(s.category)}</span>
            </div>
            <p>${escapeHtml(s.detail)}</p>
          </div>
        `
        )
        .join("");
    }
  }

  function resetForm() {
    document.getElementById("resource-form").reset();
    document.getElementById("res-id").value = "";
    document.getElementById("form-heading").textContent = "Publicar Nuevo Recurso";
    document.getElementById("save-res-btn").textContent = "Guardar Recurso";
    document.getElementById("cancel-edit-btn").classList.add("hidden");
  }

  function loadIntoForm(id) {
    const item = resources.find((r) => r.id === id);
    if (!item) return;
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

    document.getElementById("form-heading").textContent = "Editando Recurso";
    document.getElementById("save-res-btn").textContent = "Guardar Cambios";
    document.getElementById("cancel-edit-btn").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function unlock() {
    sessionStorage.setItem(SESSION_KEY, "1");
    pinScreen.classList.add("hidden");
    adminApp.classList.remove("hidden");
    syncFromCloud();
  }

  function setupEvents() {
    pinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if ((pinInput.value || "").trim() === String(CFG.adminPin || "2027")) {
        pinError.textContent = "";
        unlock();
      } else {
        pinError.textContent = "PIN incorrecto.";
        pinInput.select();
      }
    });

    document.getElementById("logout-btn").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      adminApp.classList.add("hidden");
      pinScreen.classList.remove("hidden");
      pinInput.value = "";
      pinInput.focus();
    });

    document.querySelectorAll(".mtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mtab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.getAttribute("data-mtab");
        document.getElementById("view-resources").classList.toggle("hidden", target !== "resources");
        document.getElementById("view-suggestions").classList.toggle("hidden", target !== "suggestions");
      });
    });

    document.getElementById("cancel-edit-btn").addEventListener("click", resetForm);
    document.getElementById("refresh-btn").addEventListener("click", () => {
      syncFromCloud();
      showToast("Lista actualizada");
    });
    document.getElementById("refresh-sug-btn").addEventListener("click", () => {
      syncFromCloud();
      showToast("Sugerencias actualizadas");
    });

    document.getElementById("resource-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("res-title").value.trim();
      const description = document.getElementById("res-desc").value.trim();
      if (title.length < 2 || description.length < 5) {
        showToast("Completa al menos el título y la descripción.");
        return;
      }

      const existingId = document.getElementById("res-id").value.trim();
      const customCover = document.getElementById("res-cover-custom").value.trim();
      const presetCover = document.getElementById("res-cover-preset").value;

      const record = {
        id: existingId || `res-${Date.now()}`,
        title,
        category: document.getElementById("res-cat").value,
        badge: document.getElementById("res-badge").value.trim() || "Recurso Gratuito",
        url: document.getElementById("res-url").value.trim(),
        urlLabel: document.getElementById("res-url-label").value.trim() || "Abrir / Descargar",
        secondaryUrl: "",
        secondaryLabel: "",
        cover: customCover || presetCover,
        description,
        featured: document.getElementById("res-featured").checked,
        forSale: document.getElementById("res-forsale").checked,
        price: document.getElementById("res-price").value.trim(),
        createdAt: new Date().toISOString()
      };

      const idx = resources.findIndex((r) => r.id === record.id);
      if (idx >= 0) {
        resources[idx] = { ...resources[idx], ...record };
      } else {
        resources.unshift(record);
      }

      saveLocalResources(resources);
      renderLists();
      resetForm();

      await postCloud({ action: "upsertResource", resource: record });
      showToast(idx >= 0 ? "Recurso actualizado ✓" : "Recurso publicado ✓");
    });

    document.getElementById("admin-res-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit]");
      if (editBtn) {
        loadIntoForm(editBtn.getAttribute("data-edit"));
        return;
      }
      const starBtn = e.target.closest("[data-star]");
      if (starBtn) {
        const id = starBtn.getAttribute("data-star");
        const item = resources.find((r) => r.id === id);
        if (!item) return;
        item.featured = !item.featured;
        saveLocalResources(resources);
        renderLists();
        await postCloud({ action: "upsertResource", resource: item });
        showToast(item.featured ? "Marcado como Destacado ★" : "Quitado de Destacados");
        return;
      }
      const delBtn = e.target.closest("[data-del]");
      if (delBtn) {
        const id = delBtn.getAttribute("data-del");
        if (!confirm("¿Seguro que quieres eliminar este recurso del portal?")) return;
        resources = resources.filter((r) => r.id !== id);
        saveLocalResources(resources);
        renderLists();
        await postCloud({ action: "deleteResource", id });
        showToast("Recurso eliminado");
      }
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    hydrate();
    setupEvents();
    if (sessionStorage.getItem(SESSION_KEY) === "1") unlock();
    else pinInput.focus();
  });
})();
