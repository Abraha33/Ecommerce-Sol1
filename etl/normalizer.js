/**
 * Text normalization: accents, casing, spaces (product / entity names).
 */
export function normalizeText(text) {
  if (!text || typeof text !== "string") return "";

  return text
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
