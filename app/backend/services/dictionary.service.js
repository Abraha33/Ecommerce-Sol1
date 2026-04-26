import { readSheet, appendRow } from "./sheets.service.js";
import { canonicalizeFieldName, normalizeKey } from "../core/validator.js";

const DICTIONARY_RANGE = "dictionaries!A2:B";
const DICTIONARY_CACHE_TTL_MS = 10000;

let dictionaryCache = {
  expiresAt: 0,
  dict: null,
  entries: null,
};

function resetDictionaryCache() {
  dictionaryCache = {
    expiresAt: 0,
    dict: null,
    entries: null,
  };
}

function cloneDictionary(dict) {
  return Object.fromEntries(
    Object.entries(dict).map(([key, values]) => [key, new Set(values)])
  );
}

function cloneEntries(entries) {
  return Object.fromEntries(
    Object.entries(entries).map(([key, values]) => [key, [...values]])
  );
}

function isCacheValid() {
  return (
    dictionaryCache.expiresAt > Date.now() &&
    dictionaryCache.dict &&
    dictionaryCache.entries
  );
}

async function loadDictionariesFromSheet() {
  const rows = await readSheet(DICTIONARY_RANGE);
  const dict = {};
  const grouped = {};

  for (const [typeRaw, valueRaw] of rows) {
    const type = canonicalizeFieldName(String(typeRaw ?? "").trim(), String(typeRaw ?? "").trim());
    const value = String(valueRaw ?? "").trim();

    if (!type || !value) continue;

    if (!dict[type]) dict[type] = new Set();
    dict[type].add(normalizeKey(value));

    if (!grouped[type]) grouped[type] = [];
    grouped[type].push(value);
  }

  Object.keys(grouped).forEach((key) => {
    grouped[key] = [...new Set(grouped[key])].sort((a, b) => a.localeCompare(b));
  });

  dictionaryCache = {
    expiresAt: Date.now() + DICTIONARY_CACHE_TTL_MS,
    dict,
    entries: grouped,
  };
}

export async function getDictionary() {
  if (!isCacheValid()) {
    await loadDictionariesFromSheet();
  }

  return cloneDictionary(dictionaryCache.dict);
}

export async function getDictionaryEntries() {
  if (!isCacheValid()) {
    await loadDictionariesFromSheet();
  }

  return cloneEntries(dictionaryCache.entries);
}

export async function queryDictionaryEntries(typeRaw, queryRaw = "", limitRaw = 20) {
  const type = canonicalizeFieldName(String(typeRaw ?? "").trim(), String(typeRaw ?? "").trim());
  const query = normalizeKey(queryRaw);
  const limit = Math.max(1, Math.min(Number(limitRaw) || 20, 50));

  const entries = await getDictionaryEntries();
  const values = entries[type] || [];

  const filtered = query
    ? values.filter((value) => normalizeKey(value).includes(query))
    : values;

  return {
    type,
    query: String(queryRaw ?? "").trim(),
    total: filtered.length,
    items: filtered.slice(0, limit),
  };
}

export async function addDictionaryValue(typeRaw, valueRaw) {
  const type = canonicalizeFieldName(String(typeRaw ?? "").trim(), String(typeRaw ?? "").trim());
  const value = String(valueRaw ?? "").trim().toUpperCase();

  if (!type || !value) {
    throw new Error("type and value are required");
  }

  const dict = await getDictionary();
  const normalizedValue = normalizeKey(value);

  if (!dict[type]?.has(normalizedValue)) {
    await appendRow("dictionaries!A:B", [type, value]);
    resetDictionaryCache();
    return { added: true };
  }

  return { added: false };
}
