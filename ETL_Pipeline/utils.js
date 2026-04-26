/**
 * UTILS.JS - Core utility functions for text processing and ID generation
 * 
 * Responsibilities:
 * - Text normalization (accents, casing, spaces)
 * - UUID/ID generation
 * - Validation helpers
 * - Dictionary system management
 */

/**
 * Normalize text by removing accents, uppercase, and extra spaces
 * @param {string} text - Text to normalize
 * @returns {string} Normalized text
 */
function normalizeText(text) {
  if (!text || typeof text !== 'string') return '';
  
  return text
    .trim()
    .toUpperCase()
    .normalize('NFD')                           // Decompose accents
    .replace(/[\u0300-\u036f]/g, '')            // Remove accent marks
    .replace(/[^A-Z0-9\s]/g, '')                // Remove special chars
    .replace(/\s+/g, ' ')                       // Normalize spaces
    .trim();
}

/**
 * Apply dictionary replacements (e.g., remove SAS, SA, LTDA)
 * @param {string} text - Text to clean
 * @param {Object} dictionary - Dictionary with replacements
 * @returns {string} Cleaned text
 */
function applyDictionary(text, dictionary = {}) {
  if (!text) return text;
  
  let result = text;
  const defaultDict = getDictionary();
  const finalDict = { ...defaultDict, ...dictionary };
  
  Object.entries(finalDict.replacements || {}).forEach(([key, value]) => {
    const regex = new RegExp(`\\b${key}\\b`, 'gi');
    result = result.replace(regex, value);
  });
  
  // Clean up extra spaces created by replacements
  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Get default dictionary for entity name cleaning
 * @returns {Object} Dictionary configuration
 */
function getDictionary() {
  return {
    replacements: {
      'SAS': '',
      'S.A.S': '',
      'SA': '',
      'S.A': '',
      'LTDA': '',
      'LTDA.': '',
      'INC': '',
      'CORP': '',
      'LLC': '',
      'AND': '&',
      'COMPANY': '',
      'CO': '',
      'GROUP': '',
      'GRUPO': '',
      'ENTERPRISE': '',
      'SERVICES': '',
      'SERVICIOS': ''
    },
    patterns: {
      removeParentheses: true,
      removeNumbers: false,
      standardizeAmpersand: true
    }
  };
}

/**
 * Generate a unique ID with prefix
 * @param {string} prefix - ID prefix (e.g., 'sup', 'brand', 'prod')
 * @returns {string} Generated ID like 'sup_a7f3x9k2'
 */
function generateId(prefix = 'id') {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${timestamp}${random}`.substring(0, 20).toLowerCase();
}

/**
 * Generate multiple IDs for batch processing
 * @param {number} count - How many IDs to generate
 * @param {string} prefix - ID prefix
 * @returns {Array<string>} Array of generated IDs
 */
function generateBatchIds(count = 1, prefix = 'id') {
  const ids = [];
  for (let i = 0; i < count; i++) {
    ids.push(generateId(prefix));
  }
  return ids;
}

/**
 * Validate if text is a valid entity name
 * @param {string} text - Text to validate
 * @returns {Object} Validation result with errors array
 */
function validateEntityName(text) {
  const errors = [];
  
  if (!text || typeof text !== 'string') {
    errors.push('Name must be a non-empty string');
    return { valid: false, errors };
  }
  
  if (text.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  }
  
  if (text.length > 255) {
    errors.push('Name must be less than 255 characters');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Check if string contains any of the provided keywords (case-insensitive)
 * @param {string} text - Text to search in
 * @param {Array<string>} keywords - Keywords to find
 * @returns {boolean} True if any keyword found
 */
function containsKeywords(text, keywords = []) {
  if (!text || !keywords.length) return false;
  
  const normalized = normalizeText(text);
  return keywords.some(keyword => 
    normalized.includes(normalizeText(keyword))
  );
}

/**
 * Count words in a string
 * @param {string} text - Text to count
 * @returns {number} Word count
 */
function wordCount(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).length;
}

/**
 * Extract numbers from text
 * @param {string} text - Text to extract from
 * @returns {Array<number>} Array of numbers found
 */
function extractNumbers(text) {
  if (!text) return [];
  
  const matches = text.match(/\d+\.?\d*/g);
  return matches ? matches.map(Number) : [];
}

/**
 * Fuzzy match similarity between two strings (0-1)
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score (0-1)
 */
function stringSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  
  const s1 = normalizeText(str1);
  const s2 = normalizeText(str2);
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1;
  
  const editDistance = getLevenshteinDistance(shorter, longer);
  return (longer.length - editDistance) / longer.length;
}

/**
 * Calculate Levenshtein distance between two strings
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} Distance
 */
function getLevenshteinDistance(a, b) {
  const matrix = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

/**
 * Detect duplicates based on similarity threshold
 * @param {Array<string>} items - Items to check
 * @param {number} threshold - Similarity threshold (0-1)
 * @returns {Array<Object>} Array of duplicate groups
 */
function detectDuplicates(items = [], threshold = 0.85) {
  const duplicates = [];
  const processed = new Set();
  
  for (let i = 0; i < items.length; i++) {
    if (processed.has(i)) continue;
    
    const group = [{ index: i, value: items[i] }];
    
    for (let j = i + 1; j < items.length; j++) {
      if (processed.has(j)) continue;
      
      const similarity = stringSimilarity(items[i], items[j]);
      if (similarity >= threshold) {
        group.push({ index: j, value: items[j] });
        processed.add(j);
      }
    }
    
    if (group.length > 1) {
      duplicates.push(group);
      processed.add(i);
    }
  }
  
  return duplicates;
}

/**
 * Deep clone an object (works for JSON-serializable objects)
 * @param {*} obj - Object to clone
 * @returns {*} Cloned object
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (obj instanceof Object) {
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }
  return obj;
}
