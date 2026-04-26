import { getDictionary } from "./dictionary.service.js";
import { createProposal } from "./proposals.service.js";
import { readSheet, updateCell } from "./sheets.service.js";
import { normalizeProductInput, validateProduct } from "../core/validator.js";

const PRODUCTS_HEADER_RANGE = "products!A1:Z1";
const PRODUCTS_DATA_RANGE = "products!A2:Z";
const ALLOWED_FIELDS = ["category", "product_type", "brand", "supplier"];

function columnIndexToLetter(columnIndexZeroBased) {
  let n = columnIndexZeroBased + 1;
  let output = "";

  while (n > 0) {
    const remainder = (n - 1) % 26;
    output = String.fromCharCode(65 + remainder) + output;
    n = Math.floor((n - 1) / 26);
  }

  return output;
}

function buildHeaderMap(headers) {
  return headers.reduce((acc, header, index) => {
    const key = String(header ?? "").trim();
    if (key) acc[key] = index;
    return acc;
  }, {});
}

function sanitizeUpdates(updates) {
  const normalizedUpdates = normalizeProductInput(updates);
  const safeUpdates = {};

  for (const field of ALLOWED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(normalizedUpdates, field)) continue;
    safeUpdates[field] = normalizedUpdates[field];
  }

  return safeUpdates;
}

export async function getProducts() {
  const [headerRows, rows] = await Promise.all([
    readSheet(PRODUCTS_HEADER_RANGE),
    readSheet(PRODUCTS_DATA_RANGE),
  ]);

  return {
    headers: headerRows[0] || [],
    rows: rows || [],
  };
}

export async function updateProduct({ row, updates, user }) {
  const rowNumber = Number(row);
  if (!Number.isInteger(rowNumber) || rowNumber < 2) {
    throw new Error("row must be a valid spreadsheet row number (>= 2)");
  }

  if (!updates || typeof updates !== "object") {
    throw new Error("updates must be an object");
  }

  const safeUpdates = sanitizeUpdates(updates);
  const updateKeys = Object.keys(safeUpdates);

  if (!updateKeys.length) {
    throw new Error(`updates must include at least one controlled field: ${ALLOWED_FIELDS.join(", ")}`);
  }

  const [{ headers, rows }, dict] = await Promise.all([getProducts(), getDictionary()]);
  const headerMap = buildHeaderMap(headers);
  const dataRowIndex = rowNumber - 2;
  const currentRow = rows[dataRowIndex];

  if (!currentRow) {
    throw new Error(`products row ${rowNumber} not found`);
  }

  const requiredHeaders = [...ALLOWED_FIELDS, "status"];
  const missingHeaders = requiredHeaders.filter((header) => headerMap[header] == null);

  if (missingHeaders.length) {
    throw new Error(`Missing required products headers: ${missingHeaders.join(", ")}`);
  }

  const mergedProduct = ALLOWED_FIELDS.reduce((acc, field) => {
    const currentValue = currentRow[headerMap[field]] ?? "";
    acc[field] = currentValue;
    return acc;
  }, {});

  for (const key of updateKeys) {
    mergedProduct[key] = safeUpdates[key];
  }

  const validation = validateProduct(mergedProduct, dict);

  for (const [field, value] of Object.entries(safeUpdates)) {
    const columnLetter = columnIndexToLetter(headerMap[field]);
    await updateCell(`products!${columnLetter}${rowNumber}`, value);
  }

  const statusColumn = columnIndexToLetter(headerMap.status);
  await updateCell(`products!${statusColumn}${rowNumber}`, validation.status);

  let proposalsCreated = 0;
  const pending_fields = [];
  for (const proposal of validation.proposals) {
    pending_fields.push(proposal.type);
    const result = await createProposal({
      type: proposal.type,
      value: proposal.value,
      user,
    });

    if (result.created) proposalsCreated += 1;
  }

  return {
    status: validation.status,
    errors: validation.errors,
    proposals_created: proposalsCreated,
    pending_fields: [...new Set(pending_fields)],
    updated_fields: updateKeys,
  };
}
