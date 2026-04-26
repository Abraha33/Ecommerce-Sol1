/**
 * ETL → Google Sheets
 * - Menú: preparar hojas e importar products_clean.json (formato { processed, validation }).
 * - URL del JSON: hoja _config celda B1, o propiedad de script JSON_URL.
 *
 * JSON público en Drive (ejemplo de URL):
 * https://drive.google.com/uc?export=download&id=TU_FILE_ID
 */

var PRODUCTS_SHEET = "products";
var CONFIG_SHEET = "_config";
var DICT_SHEET = "dictionaries";
var PENDING_SHEET = "dictionary_pending";
var STATUS_COL = "status";

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("ETL Catálogo")
    .addItem("1. Preparar libro (hojas + config)", "setupWorkbook")
    .addItem("2. Importar desde URL (_config!B1)", "exportProductsFromUrl")
    .addItem("3. Validar (READY / PARTIAL / INVALID)", "validateProducts")
    .addSeparator()
    .addItem("Instalar trigger On edit", "installOnEditTrigger")
    .addSeparator()
    .addItem("Abrir documentación (Logger)", "logHelp")
    .addToUi();
}
function doGet(e) {
  try {
    requireApiKey_(e);

    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "ping";
    if (action === "ping") {
      return json_(200, { ok: true, msg: "web app alive" });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return json_(500, { ok: false, error: "No active spreadsheet" });

    if (action === "products") {
      return json_(200, readSheetAsJson_(ss.getSheetByName(PRODUCTS_SHEET)));
    }
    if (action === "dictionaries") {
      return json_(200, readSheetAsJson_(ss.getSheetByName(DICT_SHEET)));
    }
    if (action === "pending") {
      return json_(200, readSheetAsJson_(ss.getSheetByName(PENDING_SHEET)));
    }

    return json_(400, { ok: false, error: "Unknown action", action: action });
  } catch (err) {
    return json_(401, { ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    requireApiKey_(e);

    var payload = parseBody_(e);
    var action = String(payload.action || "");

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return json_(500, { ok: false, error: "No active spreadsheet" });

    if (action === "updateCell") {
      // payload: { action, sheet, row, col, value }
      var sheetName = String(payload.sheet || PRODUCTS_SHEET);
      var row = Number(payload.row);
      var col = String(payload.col || "").toUpperCase(); // A1 letter(s)
      var value = payload.value;
      if (!sheetName || !row || !col) return json_(400, { ok: false, error: "sheet,row,col required" });

      var sh = ss.getSheetByName(sheetName);
      if (!sh) return json_(400, { ok: false, error: "Sheet not found", sheet: sheetName });

      sh.getRange(col + row).setValue(value == null ? "" : value);
      return json_(200, { ok: true });
    }

    if (action === "approvePending") {
      // payload: { action, type, value }
      var type = String(payload.type || "").trim();
      var value2 = String(payload.value || "").trim();
      if (!type || !value2) return json_(400, { ok: false, error: "type,value required" });

      var dict = ss.getSheetByName(DICT_SHEET);
      var pending = ss.getSheetByName(PENDING_SHEET);
      if (!dict || !pending) return json_(500, { ok: false, error: "Missing dictionaries/pending sheets" });

      // Add to dictionaries if missing
      var dictData = dict.getDataRange().getValues();
      var exists = false;
      for (var i = 1; i < dictData.length; i++) {
        if (String(dictData[i][0]).trim() === type && String(dictData[i][1]).trim() === value2) {
          exists = true;
          break;
        }
      }
      if (!exists) dict.appendRow([type, value2]);

      // Mark pending row as approved (first match)
      var pendingData = pending.getDataRange().getValues();
      for (var j = 1; j < pendingData.length; j++) {
        if (String(pendingData[j][0]).trim() === type && String(pendingData[j][1]).trim() === value2) {
          pending.getRange(j + 1, 3).setValue("approved"); // status col
          break;
        }
      }

      return json_(200, { ok: true, addedToDictionary: !exists });
    }

    if (action === "validateAll") {
      validateProducts();
      return json_(200, { ok: true });
    }

    return json_(400, { ok: false, error: "Unknown action", action: action });
  } catch (err2) {
    return json_(401, { ok: false, error: String(err2 && err2.message ? err2.message : err2) });
  }
}

function requireApiKey_(e) {
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty("API_KEY");
  if (!expected) {
    throw new Error("Missing API_KEY in Script Properties");
  }

  var keyFromQuery = e && e.parameter ? String(e.parameter.key || "") : "";
  // Note: Apps Script WebApp doesn't reliably expose custom headers in all setups,
  // so we support ?key= as the portable option.
  var key = String(keyFromQuery || "").trim();
  if (!key || key !== expected) {
    throw new Error("Unauthorized");
  }
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  var raw = e.postData.contents;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function json_(code, obj) {
  var out = ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
  // ContentService doesn't allow setting status code, but we keep 'code' for consistency.
  return out;
}

function readSheetAsJson_(sheet) {
  if (!sheet) return { ok: false, error: "Sheet not found" };
  var values = sheet.getDataRange().getValues();
  if (!values.length) return { headers: [], rows: [] };
  return { headers: values[0], rows: values.slice(1) };
}

function logHelp() {
  var msg =
    "1) Sube data/normalized/products_clean.json a Drive → Compartir → Cualquiera con el enlace.\n" +
    "2) URL: https://drive.google.com/uc?export=download&id=FILE_ID\n" +
    "3) Pega en _config!B1 → menú Importar.";
  Logger.log(msg);
  SpreadsheetApp.getUi().alert(msg);
}

/**
 * Crea hojas products y _config; encabezados listos para etiquetado.
 */
function setupWorkbook() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error("Abre este script desde un Google Sheet (Extensión > Apps Script).");
  }

  var sh = ss.getSheetByName(PRODUCTS_SHEET);
  if (!sh) sh = ss.insertSheet(PRODUCTS_SHEET);
  sh.clear();
  sh.appendRow([
    "nombre",
    "normalized_name",
    "entity_type",
    "sku",
    "category",
    "brand",
    "supplier",
    "product_type",
    STATUS_COL,
    "presentation_packaging",
    "presentation_qty",
    "presentation_parsed"
  ]);
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, 12);

  var cfg = ss.getSheetByName(CONFIG_SHEET);
  if (!cfg) cfg = ss.insertSheet(CONFIG_SHEET);
  cfg.clear();
  cfg.getRange("A1").setValue("JSON_URL (HTTPS, products_clean.json)");
  cfg.getRange("B1").setValue("");
  cfg.getRange("A1:B1").setFontWeight("bold");
  cfg.setColumnWidth(2, 420);
  cfg.getRange("A3").setValue(
    "Ejemplo Drive: https://drive.google.com/uc?export=download&id=FILE_ID"
  );

  var dict = ss.getSheetByName(DICT_SHEET);
  if (!dict) dict = ss.insertSheet(DICT_SHEET);
  dict.clear();
  dict.appendRow(["type", "value"]);
  dict.setFrozenRows(1);
  dict.autoResizeColumns(1, 2);

  var pending = ss.getSheetByName(PENDING_SHEET);
  if (!pending) pending = ss.insertSheet(PENDING_SHEET);
  pending.clear();
  pending.appendRow(["type", "value", "status", "source", "created_at"]);
  pending.setFrozenRows(1);
  pending.autoResizeColumns(1, 5);

  SpreadsheetApp.getActiveSpreadsheet().toast(
    "Listo. Pega URL en _config!B1 y ejecuta Importar."
  );
}

/**
 * Lee URL desde _config!B1 o Script property JSON_URL.
 */
function exportProductsFromUrl() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error("No hay spreadsheet activo.");
  }
  var cfg = ss.getSheetByName(CONFIG_SHEET);
  var url =
    (cfg && String(cfg.getRange("B1").getValue() || "").trim()) ||
    PropertiesService.getScriptProperties().getProperty("JSON_URL") ||
    "";
  url = String(url).trim();
  if (url.indexOf("http") !== 0) {
    SpreadsheetApp.getUi().alert(
      "Falta URL válida. Ponla en la hoja _config celda B1, o define la propiedad de script JSON_URL."
    );
    return;
  }
  exportProducts(url);
}

/**
 * Importa JSON y escribe en products.
 * @param {string} url URL HTTPS al JSON (array processed o legacy data).
 */
function exportProducts(url) {
  url = String(url || "").trim();
  if (!url) {
    throw new Error("URL vacía");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error("No hay spreadsheet activo.");
  }

  var response = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true,
    followRedirects: true
  });
  var code = response.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error("HTTP " + code + " al obtener JSON");
  }

  var json = JSON.parse(response.getContentText());
  var rows = json.processed || json.data || [];
  if (!rows.length) {
    SpreadsheetApp.getUi().alert("El JSON no tiene processed ni data con filas.");
    return;
  }

  var sheet = ss.getSheetByName(PRODUCTS_SHEET);
  if (!sheet) {
    setupWorkbook();
    sheet = ss.getSheetByName(PRODUCTS_SHEET);
  }

  var header = [
    "nombre",
    "normalized_name",
    "entity_type",
    "sku",
    "category",
    "brand",
    "supplier",
    "product_type",
    STATUS_COL,
    "presentation_packaging",
    "presentation_qty",
    "presentation_parsed"
  ];
  var out = [header];

  rows.forEach(function (p) {
    var pres = p.presentation || {};
    out.push([
      p.nombre,
      p.normalized_name,
      p.entity_type || (p.classification && p.classification.type) || p.type,
      p.sku,
      p.category,
      "", // brand (manual)
      "", // supplier (manual)
      "", // product_type (manual)
      "", // status (computed)
      pres.packaging_type || "",
      pres.quantity != null ? pres.quantity : "",
      pres.parsed === true ? "yes" : pres.parsed === false ? "no" : ""
    ]);
  });

  sheet.clear();
  sheet.getRange(1, 1, out.length, header.length).setValues(out);
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, header.length);

  SpreadsheetApp.getActiveSpreadsheet().toast("Importadas " + rows.length + " filas.");
}

function installOnEditTrigger() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("No hay spreadsheet activo.");

  // Evita duplicados.
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "onEdit") {
      SpreadsheetApp.getUi().alert("Trigger ya existe (onEdit).");
      return;
    }
  }

  ScriptApp.newTrigger("onEdit").forSpreadsheet(ss).onEdit().create();
  SpreadsheetApp.getUi().alert("Trigger onEdit instalado. Edita una celda para validar.");
}

function onEdit(e) {
  // Simple trigger: valida solo la fila editada (rápido).
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (sheet.getName() !== PRODUCTS_SHEET) return;
    if (e.range.getRow() === 1) return; // header
    validateProductsRow_(sheet, e.range.getRow());
  } catch (err) {
    // Evitar romper la edición por errores.
    Logger.log("onEdit error: " + err);
  }
}

function validateProducts() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(PRODUCTS_SHEET);
  var dictSheet = ss.getSheetByName(DICT_SHEET);
  var pendingSheet = ss.getSheetByName(PENDING_SHEET);
  if (!sheet) throw new Error("Falta hoja: " + PRODUCTS_SHEET);
  if (!dictSheet) throw new Error("Falta hoja: " + DICT_SHEET);
  if (!pendingSheet) throw new Error("Falta hoja: " + PENDING_SHEET);

  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return;
  var headers = data[0];
  var rows = data.slice(1);

  var idx = buildIndex_(headers);
  ensureColumnsExist_(idx);

  var dict = readDictionaries_(dictSheet);
  var pendingCache = readPendingCache_(pendingSheet);
  var pendingToAppend = [];

  var statuses = [];
  var colors = [];
  for (var i = 0; i < rows.length; i++) {
    var res = validateRow_(rows[i], idx, dict, pendingCache, pendingToAppend);
    statuses.push([res.status]);
    colors.push([res.color]);
  }

  // Batch write: status column.
  var statusCol = idx.status + 1;
  sheet.getRange(2, statusCol, statuses.length, 1).setValues(statuses);

  // Batch background: 1 color per row across all columns.
  var bg = [];
  for (var r = 0; r < rows.length; r++) {
    var rowColors = [];
    for (var c = 0; c < headers.length; c++) rowColors.push(colors[r][0]);
    bg.push(rowColors);
  }
  sheet.getRange(2, 1, bg.length, headers.length).setBackgrounds(bg);

  // Batch append to pending (avoid appendRow inside loops).
  if (pendingToAppend.length) {
    pendingSheet
      .getRange(pendingSheet.getLastRow() + 1, 1, pendingToAppend.length, 5)
      .setValues(pendingToAppend);
    pendingSheet.autoResizeColumns(1, 5);
  }

  Logger.log("✅ Validación completada (" + rows.length + " filas)");
}

function validateProductsRow_(sheet, rowNumber) {
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var idx = buildIndex_(headers);
  ensureColumnsExist_(idx);

  var dictSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DICT_SHEET);
  var pendingSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PENDING_SHEET);
  var dict = readDictionaries_(dictSheet);
  var pendingCache = readPendingCache_(pendingSheet);
  var pendingToAppend = [];

  var row = data[rowNumber - 1];
  var res = validateRow_(row, idx, dict, pendingCache, pendingToAppend);

  sheet.getRange(rowNumber, idx.status + 1).setValue(res.status);
  sheet.getRange(rowNumber, 1, 1, headers.length).setBackground(res.color);

  if (pendingToAppend.length) {
    pendingSheet
      .getRange(pendingSheet.getLastRow() + 1, 1, pendingToAppend.length, 5)
      .setValues(pendingToAppend);
  }
}

function buildIndex_(headers) {
  function colIndex(name) {
    return headers.indexOf(name);
  }
  return {
    category: colIndex("category"),
    brand: colIndex("brand"),
    supplier: colIndex("supplier"),
    product_type: colIndex("product_type"),
    status: colIndex(STATUS_COL)
  };
}

function ensureColumnsExist_(idx) {
  var missing = [];
  Object.keys(idx).forEach(function (k) {
    if (idx[k] < 0) missing.push(k);
  });
  if (missing.length) {
    throw new Error("Faltan columnas en products: " + missing.join(", "));
  }
}

function readDictionaries_(dictSheet) {
  var dictData = dictSheet.getDataRange().getValues();
  var dict = {};
  for (var i = 1; i < dictData.length; i++) {
    var type = String(dictData[i][0] || "").trim();
    var value = String(dictData[i][1] || "").trim();
    if (!type || !value) continue;
    if (!dict[type]) dict[type] = {};
    dict[type][value] = true; // set-like
  }
  return dict;
}

function readPendingCache_(pendingSheet) {
  var cache = {};
  if (!pendingSheet) return cache;

  var values = pendingSheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    var type = String(values[i][0] || "").trim();
    var value = String(values[i][1] || "").trim();
    if (!type || !value) continue;
    cache[type + "||" + value] = true;
  }
  return cache;
}

function addToPending_(type, value, pendingCache, pendingToAppend, source) {
  type = String(type || "").trim();
  value = String(value || "").trim();
  if (!type || !value) return;

  var key = type + "||" + value;
  if (pendingCache[key]) return;
  pendingCache[key] = true;

  pendingToAppend.push([
    type,
    value,
    "pending",
    source || "manual",
    new Date()
  ]);
}

function validateRow_(row, idx, dict, pendingCache, pendingToAppend) {
  var missingRequired = 0;
  var missingInDictionary = 0;

  var category = row[idx.category];
  var brand = row[idx.brand];
  var supplier = row[idx.supplier];
  var productType = row[idx.product_type];

  // Required
  if (!category) missingRequired++;
  if (!brand) missingRequired++;
  if (!productType) missingRequired++;

  // Dictionary checks:
  // - si no existe → se registra en pending (gobernanza)
  // - el estado debe ser PARTIAL (si no faltan obligatorios)
  if (category && !(dict.category && dict.category[String(category)])) {
    addToPending_("category", category, pendingCache, pendingToAppend, "manual");
    missingInDictionary++;
  }
  if (brand && !(dict.brand && dict.brand[String(brand)])) {
    addToPending_("brand", brand, pendingCache, pendingToAppend, "manual");
    missingInDictionary++;
  }
  if (supplier && !(dict.supplier && dict.supplier[String(supplier)])) {
    addToPending_("supplier", supplier, pendingCache, pendingToAppend, "manual");
    missingInDictionary++;
  }

  var status = "READY";
  if (missingRequired > 0) status = "INVALID";
  else if (missingInDictionary > 0) status = "PARTIAL";

  var color = "#b7e1cd"; // green
  if (status === "PARTIAL") color = "#fff2cc";
  if (status === "INVALID") color = "#f4c7c3";

  return { status: status, color: color };
}

/**
 * Crea un Google Sheet nuevo (útil si el proyecto Apps Script es independiente).
 * Ejecuta desde el editor: elige createDemoCatalogWorkbook y Run.
 * @returns {string} URL del libro creado
 */
function createDemoCatalogWorkbook() {
  var name =
    "ETL Demo Catálogo " +
    Utilities.formatDate(new Date(), "America/Mexico_City", "yyyy-MM-dd HH:mm");
  var ss = SpreadsheetApp.create(name);

  var sh = ss.getSheets()[0];
  sh.setName(PRODUCTS_SHEET);
  sh.clear();
  sh.appendRow([
    "nombre",
    "normalized_name",
    "entity_type",
    "sku",
    "category",
    "brand",
    "supplier",
    "product_type",
    STATUS_COL,
    "presentation_packaging",
    "presentation_qty",
    "presentation_parsed"
  ]);
  sh.setFrozenRows(1);

  var cfg = ss.insertSheet(CONFIG_SHEET);
  cfg.getRange("A1").setValue("JSON_URL");
  cfg.getRange("B1").setValue("");
  cfg
    .getRange("A3")
    .setValue(
      "Pega URL del JSON público y vuelve a abrir el libro → Extensión > Apps Script → pega este código o usa contenedor."
    );

  var url = ss.getUrl();
  Logger.log("Nuevo libro: " + url);
  return url;
}
