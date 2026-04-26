/**
 * PARSER.JS - Parse product presentations and descriptions
 * 
 * Parses text like:
 * - "Caja x 200 und"
 * - "Paq x 50"
 * - "A partir de 10"
 * - "Blister de 6 unidades"
 */

/**
 * Parse presentation text into structured data
 * @param {string} text - Presentation text to parse
 * @returns {Object} Parsed presentation data
 */
function parsePresentation(text) {
  if (!text || typeof text !== 'string') {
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
  
  // Extract numbers
  const numbers = extractNumbers(text);
  
  // Detect unit type (unidades, kilos, litros, etc.)
  const unitDetection = detectUnitType(normalized);
  if (unitDetection) {
    result.unit_type = unitDetection.unit;
    result.unit_base = unitDetection.base;
    result.confidence += 0.2;
  }
  
  // Detect packaging type (caja, paquete, blister, etc.)
  const packagingDetection = detectPackagingType(normalized);
  if (packagingDetection) {
    result.packaging_type = packagingDetection.type;
    result.confidence += 0.2;
  }
  
  // Extract primary quantity (the main number after x or de)
  const quantityMatch = extractQuantity(text, numbers);
  if (quantityMatch) {
    result.quantity = quantityMatch.quantity;
    result.factor_conversion = quantityMatch.quantity;
    result.confidence += 0.3;
  }
  
  // Detect minimum quantity (A partir de, Min, Minimum)
  const minimumMatch = extractMinimumQuantity(text, numbers);
  if (minimumMatch) {
    result.minimum_quantity = minimumMatch;
    result.confidence += 0.15;
  }
  
  // Check for range patterns (e.g., "10-100", "10 a 100")
  const rangeMatch = extractRange(text, numbers);
  if (rangeMatch) {
    result.quantity_range = rangeMatch;
    result.confidence += 0.15;
  }
  
  result.parsed = result.confidence > 0.3;
  return result;
}

/**
 * Detect unit type from text
 * @param {string} normalized - Normalized text
 * @returns {Object|null} Unit detection result
 */
function detectUnitType(normalized) {
  const unitPatterns = {
    'unidad': { unit: 'unit', base: 'und', abbreviations: ['UND', 'UNIT', 'UNITS', 'U', 'UNIDADES'] },
    'kilogramo': { unit: 'weight', base: 'kg', abbreviations: ['KG', 'KILO', 'KILOS', 'KILOGRAMO', 'KILOGRAMOS', 'K'] },
    'gramo': { unit: 'weight', base: 'g', abbreviations: ['G', 'GRAMO', 'GRAMOS', 'GR', 'GRS'] },
    'litro': { unit: 'volume', base: 'L', abbreviations: ['L', 'LT', 'LITRO', 'LITROS', 'LTS'] },
    'mililitro': { unit: 'volume', base: 'ml', abbreviations: ['ML', 'MILILITRO', 'MILILITROS', 'MLS'] },
    'metro': { unit: 'length', base: 'm', abbreviations: ['M', 'METRO', 'METROS', 'MT', 'MTS'] },
    'centimetro': { unit: 'length', base: 'cm', abbreviations: ['CM', 'CENTIMETRO', 'CENTIMETROS', 'CMS'] },
    'pulgada': { unit: 'length', base: 'in', abbreviations: ['IN', 'INCH', 'PULGADA', 'PULGADAS'] }
  };
  
  for (const [key, pattern] of Object.entries(unitPatterns)) {
    for (const abbr of pattern.abbreviations) {
      if (normalized.includes(abbr)) {
        return {
          unit: pattern.unit,
          base: pattern.base,
          matched: abbr
        };
      }
    }
  }
  
  return null;
}

/**
 * Detect packaging type from text
 * @param {string} normalized - Normalized text
 * @returns {Object|null} Packaging detection result
 */
function detectPackagingType(normalized) {
  const packagingPatterns = {
    'CAJA': 'box',
    'PAQUETE': 'package',
    'BLISTER': 'blister',
    'BOLSA': 'bag',
    'SOBRE': 'sachet',
    'LATA': 'can',
    'BOTELLA': 'bottle',
    'FRASCO': 'jar',
    'TUBO': 'tube',
    'ROLLO': 'roll',
    'PLIEGO': 'sheet',
    'PACA': 'pack',
    'BULTO': 'bale',
    'PALLET': 'pallet',
    'CONTENEDOR': 'container',
    'CARTULINA': 'cardboard',
    'CARTUCHOS': 'cartridge'
  };
  
  for (const [keyword, type] of Object.entries(packagingPatterns)) {
    if (normalized.includes(keyword)) {
      return {
        type: type,
        matched: keyword
      };
    }
  }
  
  return null;
}

/**
 * Extract primary quantity from text
 * @param {string} text - Original text
 * @param {Array<number>} numbers - Extracted numbers
 * @returns {Object|null} Quantity extraction result
 */
function extractQuantity(text, numbers = []) {
  if (!numbers.length) return null;
  
  // Look for patterns like "x 200", "de 50", "por 100"
  const patterns = [
    /x\s*(\d+\.?\d*)/i,           // "x 200"
    /por\s*(\d+\.?\d*)/i,         // "por 100"
    /de\s*(\d+\.?\d*)/i,          // "de 50" (but not "A partir de")
    /(\d+\.?\d*)\s*(?:und|unit|unidades|units)/i,  // "200 und"
    /(?:box|caja|paquete|blister)\s*x?\s*(\d+\.?\d*)/i  // "Caja x 200"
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
  
  // If no pattern matches but we have numbers, use the first significant number
  if (numbers.length > 0) {
    const firstNum = numbers[0];
    if (firstNum > 1) {  // Avoid using just "1"
      return {
        quantity: firstNum,
        matched_pattern: 'default_first_number'
      };
    }
  }
  
  return null;
}

/**
 * Extract minimum quantity from text
 * @param {string} text - Original text
 * @param {Array<number>} numbers - Extracted numbers
 * @returns {number|null} Minimum quantity
 */
function extractMinimumQuantity(text, numbers = []) {
  const patterns = [
    /a\s+partir\s+de\s+(\d+\.?\d*)/i,    // "A partir de 10"
    /minimo\s*:?\s*(\d+\.?\d*)/i,        // "Minimo: 10"
    /min\s*:?\s*(\d+\.?\d*)/i,           // "Min: 10"
    /minimum\s*:?\s*(\d+\.?\d*)/i,       // "Minimum: 10"
    /desde\s+(\d+\.?\d*)/i               // "Desde 10"
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return parseFloat(match[1]);
    }
  }
  
  return null;
}

/**
 * Extract quantity range from text
 * @param {string} text - Original text
 * @param {Array<number>} numbers - Extracted numbers
 * @returns {Object|null} Range data
 */
function extractRange(text, numbers = []) {
  // Patterns like "10-100", "10 a 100", "10 hasta 100"
  const patterns = [
    /(\d+\.?\d*)\s*-\s*(\d+\.?\d*)/,           // "10-100"
    /(\d+\.?\d*)\s+a\s+(\d+\.?\d*)/i,          // "10 a 100"
    /(\d+\.?\d*)\s+hasta\s+(\d+\.?\d*)/i,      // "10 hasta 100"
    /(\d+\.?\d*)\s+al?\s+(\d+\.?\d*)/i         // "10 al 100"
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

/**
 * Batch parse multiple presentations
 * @param {Array<string>} texts - Array of presentation texts
 * @returns {Array<Object>} Array of parsed presentations
 */
function parsePresentationBatch(texts = []) {
  return texts.map((text, index) => ({
    index,
    raw: text,
    parsed: parsePresentation(text)
  }));
}

/**
 * Standardize presentation text to consistent format
 * @param {Object} parsed - Parsed presentation object
 * @returns {string} Standardized presentation text
 */
function standardizePresentation(parsed) {
  if (!parsed.parsed) {
    return parsed.raw;
  }
  
  const parts = [];
  
  if (parsed.packaging_type) {
    parts.push(parsed.packaging_type.toUpperCase());
  }
  
  if (parsed.quantity) {
    parts.push(`x ${parsed.quantity}`);
  }
  
  if (parsed.unit_type) {
    parts.push(parsed.unit_type.toUpperCase());
  }
  
  if (parsed.minimum_quantity) {
    parts.push(`(Min: ${parsed.minimum_quantity})`);
  }
  
  if (parsed.quantity_range) {
    const { min, max } = parsed.quantity_range;
    parts.push(`(${min}-${max})`);
  }
  
  return parts.join(' ') || parsed.raw;
}

/**
 * Compare two presentations for equivalence
 * @param {string} text1 - First presentation text
 * @param {string} text2 - Second presentation text
 * @returns {boolean} True if equivalent
 */
function areEquivalentPresentations(text1, text2) {
  const parsed1 = parsePresentation(text1);
  const parsed2 = parsePresentation(text2);
  
  // Check if key fields match
  return (
    parsed1.packaging_type === parsed2.packaging_type &&
    parsed1.quantity === parsed2.quantity &&
    parsed1.unit_type === parsed2.unit_type
  );
}
