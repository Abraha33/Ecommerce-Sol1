/**
 * Parse presentation strings (caja x 200 und, a partir de 10, etc.).
 */
import { normalizeText } from "./normalizer.js";

function extractNumbers(text) {
  if (!text) return [];
  const matches = text.match(/\d+\.?\d*/g);
  return matches ? matches.map(Number) : [];
}

export function parsePresentation(text) {
  if (!text || typeof text !== "string") {
    return {
      unit_base: null,
      factor_conversion: 1,
      quantity: null,
      minimum_quantity: null,
      packaging_type: null,
      unit_type: null,
      raw: text,
      parsed: false,
      confidence: 0
    };
  }

  const normalized = normalizeText(text);
  const result = {
    unit_base: null,
    factor_conversion: 1,
    quantity: null,
    minimum_quantity: null,
    packaging_type: null,
    unit_type: null,
    raw: text,
    parsed: false,
    confidence: 0,
    notes: []
  };

  const numbers = extractNumbers(text);

  const unitDetection = detectUnitType(normalized);
  if (unitDetection) {
    result.unit_type = unitDetection.unit;
    result.unit_base = unitDetection.base;
    result.confidence += 0.2;
  }

  const packagingDetection = detectPackagingType(normalized);
  if (packagingDetection) {
    result.packaging_type = packagingDetection.type;
    result.confidence += 0.2;
  }

  const quantityMatch = extractQuantity(text, numbers);
  if (quantityMatch) {
    result.quantity = quantityMatch.quantity;
    result.factor_conversion = quantityMatch.quantity;
    result.confidence += 0.3;
  }

  const minimumMatch = extractMinimumQuantity(text, numbers);
  if (minimumMatch) {
    result.minimum_quantity = minimumMatch;
    result.confidence += 0.15;
  }

  const rangeMatch = extractRange(text, numbers);
  if (rangeMatch) {
    result.quantity_range = rangeMatch;
    result.confidence += 0.15;
  }

  result.parsed = result.confidence > 0.3;
  return result;
}

function detectUnitType(normalized) {
  const unitPatterns = {
    unidad: {
      unit: "unit",
      base: "und",
      abbreviations: ["UND", "UNIT", "UNITS", "U", "UNIDADES"]
    },
    kilogramo: {
      unit: "weight",
      base: "kg",
      abbreviations: ["KG", "KILO", "KILOS", "KILOGRAMO", "KILOGRAMOS", "K"]
    },
    gramo: {
      unit: "weight",
      base: "g",
      abbreviations: ["G", "GRAMO", "GRAMOS", "GR", "GRS"]
    },
    litro: {
      unit: "volume",
      base: "L",
      abbreviations: ["L", "LT", "LITRO", "LITROS", "LTS"]
    },
    mililitro: {
      unit: "volume",
      base: "ml",
      abbreviations: ["ML", "MILILITRO", "MILILITROS", "MLS"]
    },
    metro: {
      unit: "length",
      base: "m",
      abbreviations: ["M", "METRO", "METROS", "MT", "MTS"]
    },
    centimetro: {
      unit: "length",
      base: "cm",
      abbreviations: ["CM", "CENTIMETRO", "CENTIMETROS", "CMS"]
    },
    pulgada: {
      unit: "length",
      base: "in",
      abbreviations: ["IN", "INCH", "PULGADA", "PULGADAS"]
    }
  };

  for (const pattern of Object.values(unitPatterns)) {
    for (const abbr of pattern.abbreviations) {
      if (normalized.includes(abbr)) {
        return { unit: pattern.unit, base: pattern.base, matched: abbr };
      }
    }
  }
  return null;
}

function detectPackagingType(normalized) {
  const packagingPatterns = {
    CAJA: "box",
    PAQUETE: "package",
    BLISTER: "blister",
    BOLSA: "bag",
    SOBRE: "sachet",
    LATA: "can",
    BOTELLA: "bottle",
    FRASCO: "jar",
    TUBO: "tube",
    ROLLO: "roll",
    PLIEGO: "sheet",
    PACA: "pack",
    BULTO: "bale",
    PALLET: "pallet",
    CONTENEDOR: "container",
    CARTULINA: "cardboard",
    CARTUCHOS: "cartridge"
  };

  for (const [keyword, type] of Object.entries(packagingPatterns)) {
    if (normalized.includes(keyword)) {
      return { type, matched: keyword };
    }
  }
  return null;
}

function extractQuantity(text, numbers = []) {
  if (!numbers.length) return null;

  const patterns = [
    /x\s*(\d+\.?\d*)/i,
    /por\s*(\d+\.?\d*)/i,
    /de\s*(\d+\.?\d*)/i,
    /(\d+\.?\d*)\s*(?:und|unit|unidades|units)/i,
    /(?:box|caja|paquete|blister)\s*x?\s*(\d+\.?\d*)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return {
        quantity: parseFloat(match[1]),
        matched_pattern: pattern.source
      };
    }
  }

  if (numbers.length > 0) {
    const firstNum = numbers[0];
    if (firstNum > 1) {
      return { quantity: firstNum, matched_pattern: "default_first_number" };
    }
  }
  return null;
}

function extractMinimumQuantity(text) {
  const patterns = [
    /a\s+partir\s+de\s+(\d+\.?\d*)/i,
    /minimo\s*:?\s*(\d+\.?\d*)/i,
    /min\s*:?\s*(\d+\.?\d*)/i,
    /minimum\s*:?\s*(\d+\.?\d*)/i,
    /desde\s+(\d+\.?\d*)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) return parseFloat(match[1]);
  }
  return null;
}

function extractRange(text) {
  const patterns = [
    /(\d+\.?\d*)\s*-\s*(\d+\.?\d*)/,
    /(\d+\.?\d*)\s+a\s+(\d+\.?\d*)/i,
    /(\d+\.?\d*)\s+hasta\s+(\d+\.?\d*)/i,
    /(\d+\.?\d*)\s+al?\s+(\d+\.?\d*)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[2]) {
      return {
        min: parseFloat(match[1]),
        max: parseFloat(match[2]),
        matched_pattern: pattern.source
      };
    }
  }
  return null;
}
