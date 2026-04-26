const table = document.getElementById("table");
const statusEl = document.getElementById("status");
const proposalsEl = document.getElementById("proposals");
const productsMetaEl = document.getElementById("products-meta");
const proposalsMetaEl = document.getElementById("proposals-meta");

const CONTROLLED_FIELDS = ["category", "brand", "supplier", "product_type"];
const STATE = {
  headers: [],
  rows: [],
  productsByRow: new Map(),
  autocompleteAborters: new Map(),
};

function setStatus(message, tone = "info") {
  statusEl.textContent = message;
  statusEl.dataset.tone = tone;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const chars = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return chars[char] || char;
  });
}

function debounce(fn, delay = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function getHeaderIndex(headerName) {
  return STATE.headers.indexOf(headerName);
}

function getCellValue(row, field) {
  const index = getHeaderIndex(field);
  if (index < 0) return "";
  return String(row?.[index] ?? "");
}

function setCellValue(row, field, value) {
  const index = getHeaderIndex(field);
  if (index < 0) return;
  row[index] = value;
}

function getStatusValue(row) {
  return getCellValue(row, "status") || "UNKNOWN";
}

function buildUpdatesFromRowState(productState) {
  const updates = {};
  for (const field of CONTROLLED_FIELDS) {
    updates[field] = productState.draft[field] ?? "";
  }
  return updates;
}

function getProductState(rowNumber) {
  return STATE.productsByRow.get(rowNumber);
}

function ensureProductState(rowNumber, rowValues) {
  if (STATE.productsByRow.has(rowNumber)) {
    return STATE.productsByRow.get(rowNumber);
  }

  const base = {};
  CONTROLLED_FIELDS.forEach((field) => {
    base[field] = getCellValue(rowValues, field);
  });

  const state = {
    base,
    draft: { ...base },
    dirty: false,
    pendingFields: new Set(),
    errors: [],
    saving: false,
  };

  STATE.productsByRow.set(rowNumber, state);
  return state;
}

function markDirty(rowNumber) {
  const rowEl = table.querySelector(`tr[data-row-number="${rowNumber}"]`);
  if (!rowEl) return;

  const productState = getProductState(rowNumber);
  rowEl.dataset.dirty = String(productState?.dirty ?? false);

  const saveButton = rowEl.querySelector(".save-row-btn");
  if (saveButton) {
    saveButton.disabled = !productState?.dirty || productState?.saving;
  }
}

function updateRowPresentation(rowNumber, status, errors = [], pendingFields = []) {
  const rowEl = table.querySelector(`tr[data-row-number="${rowNumber}"]`);
  if (!rowEl) return;

  rowEl.dataset.status = String(status || "UNKNOWN").toUpperCase();

  const statusBadge = rowEl.querySelector(".status-pill");
  if (statusBadge) statusBadge.textContent = status || "UNKNOWN";

  const feedbackEl = rowEl.querySelector(".row-feedback");
  if (feedbackEl) {
    if (errors.length) {
      feedbackEl.innerHTML = errors.map((error) => `<span class="error-chip">${escapeHtml(error)}</span>`).join("");
    } else if (pendingFields.length) {
      feedbackEl.innerHTML = pendingFields
        .map((field) => `<span class="pending-chip">${escapeHtml(field)}: pendiente aprobación</span>`)
        .join("");
    } else {
      feedbackEl.innerHTML = `<span class="ok-chip">Sin pendientes</span>`;
    }
  }

  rowEl.querySelectorAll(".cell-editor").forEach((input) => {
    const field = input.dataset.field;
    const isPending = pendingFields.includes(field);
    input.closest(".editable-cell")?.setAttribute("data-pending", String(isPending));
  });
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

function renderTable() {
  table.innerHTML = "";

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  [...STATE.headers, "acciones"].forEach((header) => {
    const th = document.createElement("th");
    th.textContent = header;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  STATE.rows.forEach((rowValues, rowIndex) => {
    const rowNumber = rowIndex + 2;
    const productState = ensureProductState(rowNumber, rowValues);
    const tr = document.createElement("tr");
    tr.dataset.rowNumber = String(rowNumber);
    tr.dataset.status = getStatusValue(rowValues);

    STATE.headers.forEach((header) => {
      const td = document.createElement("td");
      td.dataset.field = header;

      if (CONTROLLED_FIELDS.includes(header)) {
        td.className = "editable-cell";
        td.innerHTML = `
          <div class="editor-wrap">
            <input
              class="cell-editor"
              type="text"
              value="${escapeHtml(productState.draft[header] ?? "")}"
              data-field="${header}"
              data-row-number="${rowNumber}"
              autocomplete="off"
              spellcheck="false"
            />
            <div class="autocomplete-list" data-autocomplete-for="${rowNumber}:${header}"></div>
          </div>
        `;
      } else if (header === "status") {
        td.innerHTML = `<span class="status-pill">${escapeHtml(getStatusValue(rowValues))}</span>`;
      } else {
        td.textContent = rowValues[getHeaderIndex(header)] ?? "";
      }

      tr.appendChild(td);
    });

    const actionsTd = document.createElement("td");
    actionsTd.className = "actions-cell";
    actionsTd.innerHTML = `
      <div class="row-actions">
        <button class="save-row-btn" data-row-number="${rowNumber}" disabled>Guardar</button>
        <div class="row-feedback"><span class="ok-chip">Sin pendientes</span></div>
      </div>
    `;
    tr.appendChild(actionsTd);
    tbody.appendChild(tr);

    updateRowPresentation(rowNumber, getStatusValue(rowValues), [], [...productState.pendingFields]);
    markDirty(rowNumber);
  });

  table.appendChild(tbody);
  bindTableEvents();
}

function closeAutocomplete(rowNumber, field) {
  const box = document.querySelector(`[data-autocomplete-for="${rowNumber}:${field}"]`);
  if (box) box.innerHTML = "";
}

function closeAllAutocomplete() {
  document.querySelectorAll(".autocomplete-list").forEach((node) => {
    node.innerHTML = "";
  });
}

async function loadAutocomplete(rowNumber, field, query) {
  const key = `${rowNumber}:${field}`;
  const previous = STATE.autocompleteAborters.get(key);
  if (previous) previous.abort();

  const controller = new AbortController();
  STATE.autocompleteAborters.set(key, controller);

  try {
    const params = new URLSearchParams({
      type: field,
      q: query,
      limit: "8",
    });

    const result = await fetchJson(`/dictionaries/query?${params.toString()}`, {
      signal: controller.signal,
    });

    const box = document.querySelector(`[data-autocomplete-for="${rowNumber}:${field}"]`);
    if (!box) return;

    box.innerHTML = "";

    result.items.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "autocomplete-item";
      button.textContent = item;
      button.addEventListener("mousedown", (event) => {
        event.preventDefault();
        applyAutocompleteSelection(rowNumber, field, item);
      });
      box.appendChild(button);
    });

    if (!result.items.length && query.trim()) {
      const empty = document.createElement("div");
      empty.className = "autocomplete-empty";
      empty.textContent = "Sin match. Si guardás esto, queda pendiente aprobación.";
      box.appendChild(empty);
    }
  } catch (error) {
    if (error.name === "AbortError") return;
    setStatus(error.message, "error");
  }
}

const debouncedAutocomplete = debounce(loadAutocomplete, 180);

function applyAutocompleteSelection(rowNumber, field, value) {
  const rowEl = table.querySelector(`tr[data-row-number="${rowNumber}"]`);
  const input = rowEl?.querySelector(`.cell-editor[data-field="${field}"]`);
  if (!input) return;

  input.value = value;
  updateDraft(rowNumber, field, value);
  closeAutocomplete(rowNumber, field);
}

function updateDraft(rowNumber, field, rawValue) {
  const productState = getProductState(rowNumber);
  if (!productState) return;

  const nextValue = String(rawValue ?? "").trim();
  productState.draft[field] = nextValue;

  const hasChanges = CONTROLLED_FIELDS.some((candidate) => productState.draft[candidate] !== productState.base[candidate]);
  productState.dirty = hasChanges;

  if (productState.pendingFields.has(field)) {
    productState.pendingFields.delete(field);
  }

  markDirty(rowNumber);
}

async function saveRow(rowNumber) {
  const productState = getProductState(rowNumber);
  if (!productState || !productState.dirty || productState.saving) return;

  productState.saving = true;
  markDirty(rowNumber);
  setStatus(`Guardando fila ${rowNumber}...`);

  try {
    const updates = buildUpdatesFromRowState(productState);
    const result = await fetchJson("/products/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        row: rowNumber,
        updates,
        user: "frontend-ui",
      }),
    });

    const currentRow = STATE.rows[rowNumber - 2];
    CONTROLLED_FIELDS.forEach((field) => {
      const nextValue = productState.draft[field] ?? "";
      productState.base[field] = nextValue;
      setCellValue(currentRow, field, nextValue);
    });

    setCellValue(currentRow, "status", result.status);
    productState.errors = result.errors || [];
    productState.pendingFields = new Set(result.pending_fields || []);
    productState.dirty = false;

    updateRowPresentation(
      rowNumber,
      result.status,
      result.errors || [],
      [...productState.pendingFields]
    );

    markDirty(rowNumber);
    setStatus(
      result.proposals_created > 0
        ? `Fila ${rowNumber} guardada. ${result.proposals_created} proposal(s) creadas.`
        : `Fila ${rowNumber} guardada correctamente.`,
      result.status === "INVALID" ? "error" : "success"
    );

    if (result.proposals_created > 0) {
      await loadProposals();
    }
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    productState.saving = false;
    markDirty(rowNumber);
  }
}

function bindTableEvents() {
  table.querySelectorAll(".cell-editor").forEach((input) => {
    const rowNumber = Number(input.dataset.rowNumber);
    const field = input.dataset.field;

    input.addEventListener("input", () => {
      updateDraft(rowNumber, field, input.value);
      debouncedAutocomplete(rowNumber, field, input.value);
    });

    input.addEventListener("focus", () => {
      debouncedAutocomplete(rowNumber, field, input.value);
    });

    input.addEventListener("blur", () => {
      setTimeout(() => closeAutocomplete(rowNumber, field), 120);
    });
  });

  table.querySelectorAll(".save-row-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const rowNumber = Number(button.dataset.rowNumber);
      await saveRow(rowNumber);
    });
  });
}

function renderProposals(proposals) {
  proposalsEl.innerHTML = "";
  proposalsMetaEl.textContent = `${proposals.length} items`;

  if (!proposals.length) {
    proposalsEl.innerHTML = `<div class="empty-state">No hay proposals.</div>`;
    return;
  }

  proposals.forEach((proposal) => {
    const card = document.createElement("article");
    card.className = "proposal-card";
    card.dataset.status = proposal.status;
    card.innerHTML = `
      <div class="proposal-top">
        <span class="proposal-type">${escapeHtml(proposal.type)}</span>
        <span class="proposal-status">${escapeHtml(proposal.status)}</span>
      </div>
      <div class="proposal-value">${escapeHtml(proposal.value)}</div>
      <div class="proposal-meta">id: ${escapeHtml(proposal.id)} · user: ${escapeHtml(proposal.user || "system")}</div>
      <div class="proposal-actions">
        <button class="approve-btn" data-id="${escapeHtml(proposal.id)}" ${proposal.status !== "pending" ? "disabled" : ""}>Aprobar</button>
        <button class="reject-btn secondary" data-id="${escapeHtml(proposal.id)}" ${proposal.status !== "pending" ? "disabled" : ""}>Rechazar</button>
      </div>
    `;
    proposalsEl.appendChild(card);
  });

  proposalsEl.querySelectorAll(".approve-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      await resolveProposal(button.dataset.id, "approve");
    });
  });

  proposalsEl.querySelectorAll(".reject-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      await resolveProposal(button.dataset.id, "reject");
    });
  });
}

async function resolveProposal(id, action) {
  setStatus(`${action === "approve" ? "Aprobando" : "Rechazando"} proposal ${id}...`);

  try {
    await fetchJson(`/proposals/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    setStatus(`Proposal ${id} ${action === "approve" ? "aprobada" : "rechazada"}.`, "success");
    await loadProposals();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function loadProducts() {
  setStatus("Cargando productos...");
  const data = await fetchJson("/products");
  STATE.headers = data.headers || [];
  STATE.rows = data.rows || [];
  STATE.productsByRow.clear();
  productsMetaEl.textContent = `${STATE.rows.length} filas`;
  renderTable();
  setStatus("Productos cargados.", "success");
}

async function loadProposals() {
  const proposals = await fetchJson("/proposals");
  renderProposals(proposals);
}

document.getElementById("reload").addEventListener("click", async () => {
  try {
    await loadProducts();
  } catch (error) {
    setStatus(error.message, "error");
  }
});

document.getElementById("reload-proposals").addEventListener("click", async () => {
  try {
    await loadProposals();
    setStatus("Proposals recargadas.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".editor-wrap")) {
    closeAllAutocomplete();
  }
});

async function boot() {
  try {
    await Promise.all([loadProducts(), loadProposals()]);
    setStatus("UI lista.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
}

boot();
