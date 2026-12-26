/**
 * =====================================================================
 * BACKEND EN GOOGLE SHEETS PARA FARO DIGITAL (PORTAL DE RECURSOS JA)
 * =====================================================================
 * Cómo activarlo:
 * 1. Crea una Hoja de Google nueva (sheets.new) llamada "Faro Digital - Recursos JA".
 * 2. Ve a Extensiones -> Apps Script, pega este archivo completo y guarda.
 * 3. Implementar -> Nueva implementación -> App web -> Ejecutar como: Yo -> Cualquiera.
 * 4. Pega la URL "/exec" en "backendUrl" dentro de site-config.js.
 */

const ADMIN_AUTH_HASH = "bd29d3ff6c4184289100c38c9a46c0529c3d43ae0b0bc7e99db5303a0a0d2b48";
const RES_SHEET = "Recursos";
const SUG_SHEET = "Sugerencias";

function getSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "resources";
  const pin = (e && e.parameter && e.parameter.pin) || "";

  if (action === "resources") {
    const sh = getSheet(RES_SHEET, [
      "id", "title", "category", "badge", "featured",
      "description", "url", "urlLabel", "secondaryUrl", "secondaryLabel", "cover", "createdAt", "forSale", "price"
    ]);
    const rows = sh.getDataRange().getValues();
    const list = [];
    for (let i = rows.length - 1; i >= 1; i--) {
      const r = rows[i];
      if (!r[0] && !r[1]) continue;
      list.push({
        id: String(r[0] || ""),
        title: String(r[1] || ""),
        category: String(r[2] || "multimedia"),
        badge: String(r[3] || ""),
        featured: r[4] === true || String(r[4]).toUpperCase() === "TRUE",
        description: String(r[5] || ""),
        url: String(r[6] || ""),
        urlLabel: String(r[7] || ""),
        secondaryUrl: String(r[8] || ""),
        secondaryLabel: String(r[9] || ""),
        cover: String(r[10] || ""),
        createdAt: String(r[11] || ""),
        forSale: r[12] === true || String(r[12]).toUpperCase() === "TRUE",
        price: String(r[13] || "")
      });
    }
    return jsonOut({ ok: true, resources: list });
  }

  if (action === "suggestions") {
    const auth = (e && e.parameter && e.parameter.auth) || "";
    if (String(auth).toLowerCase() !== ADMIN_AUTH_HASH) return jsonOut({ ok: false, error: "No autorizado" });
    const sh = getSheet(SUG_SHEET, ["id", "name", "category", "detail", "createdAt"]);
    const rows = sh.getDataRange().getValues();
    const list = [];
    for (let i = rows.length - 1; i >= 1; i--) {
      const r = rows[i];
      if (!r[1] && !r[3]) continue;
      list.push({
        id: String(r[0] || ""),
        name: String(r[1] || ""),
        category: String(r[2] || ""),
        detail: String(r[3] || ""),
        createdAt: String(r[4] || "")
      });
    }
    return jsonOut({ ok: true, suggestions: list });
  }

  return jsonOut({ ok: true, status: "Faro Digital API activa" });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");

    if (body.action === "suggest" && body.suggestion) {
      const s = body.suggestion;
      const sh = getSheet(SUG_SHEET, ["id", "name", "category", "detail", "createdAt"]);
      sh.appendRow([s.id || "", s.name || "", s.category || "", s.detail || "", s.createdAt || new Date().toISOString()]);
      return jsonOut({ ok: true });
    }

    if (String(body.auth || "").toLowerCase() !== ADMIN_AUTH_HASH) {
      return jsonOut({ ok: false, error: "No autorizado" });
    }

    const sh = getSheet(RES_SHEET, [
      "id", "title", "category", "badge", "featured",
      "description", "url", "urlLabel", "secondaryUrl", "secondaryLabel", "cover", "createdAt", "forSale", "price"
    ]);

    if (body.action === "upsertResource" && body.resource) {
      const r = body.resource;
      const rowData = [
        r.id, r.title, r.category, r.badge, Boolean(r.featured),
        r.description, r.url, r.urlLabel, r.secondaryUrl || "", r.secondaryLabel || "",
        r.cover, r.createdAt || new Date().toISOString(), Boolean(r.forSale), r.price || ""
      ];
      const rows = sh.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(r.id)) {
          sh.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
          return jsonOut({ ok: true, updated: true });
        }
      }
      sh.appendRow(rowData);
      return jsonOut({ ok: true, created: true });
    }

    if (body.action === "deleteResource" && body.id) {
      const rows = sh.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.id)) {
          sh.deleteRow(i + 1);
          return jsonOut({ ok: true, deleted: true });
        }
      }
      return jsonOut({ ok: false, error: "No encontrado" });
    }

    return jsonOut({ ok: false, error: "Acción no reconocida" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
