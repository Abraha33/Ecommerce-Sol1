export function normalizeKey(value) {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

const CANONICAL_BY_FIELD = {
  category: new Map([
    ["CATEGORIA", "category"],
    ["CATEGORY", "category"],
  ]),
  brand: new Map([
    ["MARCA", "brand"],
    ["BRAND", "brand"],
  ]),
  supplier: new Map([
    ["PROVEEDOR", "supplier"],
    ["SUPPLIER", "supplier"],
  ]),
  product_type: new Map([
    ["TIPO_PRODUCTO", "product_type"],
    ["TIPO DE PRODUCTO", "product_type"],
    ["PRODUCT TYPE", "product_type"],
    ["PRODUCT_TYPE", "product_type"],
  ]),
};

export function normalizeValue(value) {
  return String(value ?? "").trim().toUpperCase();
}

export function canonicalizeFieldName(field, fallback = field) {
  const normalizedField = normalizeKey(field);

  for (const aliases of Object.values(CANONICAL_BY_FIELD)) {
    if (aliases.has(normalizedField)) return aliases.get(normalizedField);
  }

  return fallback;
}

export function normalizeProductInput(input = {}) {
  const normalized = {};

  for (const [rawField, rawValue] of Object.entries(input)) {
    const field = canonicalizeFieldName(rawField, rawField);
    normalized[field] = normalizeValue(rawValue);
  }

  return normalized;
}

const REQUIRED_FIELDS = ["category", "brand", "product_type"];
const DICTIONARY_FIELDS = ["category", "brand", "supplier", "product_type"];

export function validateProduct(input, dict) {
  const errors = [];
  const proposals = [];
  const normalizedInput = normalizeProductInput(input);

  for (const field of REQUIRED_FIELDS) {
    const value = normalizedInput[field] ?? "";
    if (!value) errors.push(`${field} vacío`);
  }

  for (const field of DICTIONARY_FIELDS) {
    const value = normalizedInput[field] ?? "";
    if (!value) continue;

    if (!dict[field]?.has(value)) {
      proposals.push({ type: field, value });
    }
  }

  let status = "READY";
  if (proposals.length > 0) status = "PARTIAL";
  if (errors.length > 0) status = "INVALID";

  return { status, errors, proposals };
}
