/**
 * NORMALIZER.JS - Main normalization and cleaning logic
 * 
 * Responsibilities:
 * - Normalize entity data
 * - Create standardized entity objects
 * - Handle entity deduplication
 * - Apply business rules
 */

/**
 * Normalize a single supplier/entity object
 * @param {Object} rawEntity - Raw entity data
 * @param {Object} options - Processing options
 * @returns {Object} Normalized entity
 */
function normalizeEntity(rawEntity = {}, options = {}) {
  const {
    applyDictionary = true,
    generateNewId = true,
    classifyType = true,
    detectDuplicates = false
  } = options;
  
  // Validate input
  if (!rawEntity.name) {
    return {
      valid: false,
      error: 'Entity must have a name field',
      raw: rawEntity
    };
  }
  
  const nameValidation = validateEntityName(rawEntity.name);
  if (!nameValidation.valid) {
    return {
      valid: false,
      errors: nameValidation.errors,
      raw: rawEntity
    };
  }
  
  // Initialize normalized entity
  const normalized = {
    id: generateNewId ? generateId('ent') : (rawEntity.id || generateId('ent')),
    name: rawEntity.name.trim(),
    normalized_name: '',
    type: 'unknown',
    status: rawEntity.status || 'active',
    created_at: new Date().toISOString(),
    source: rawEntity.source || 'unknown',
    metadata: {
      original_name: rawEntity.name,
      variations: [],
      aliases: []
    }
  };
  
  // Apply dictionary cleaning
  let cleanedName = rawEntity.name.trim();
  if (applyDictionary) {
    cleanedName = applyDictionary_(cleanedName, getDictionary());
  }
  
  // Normalize text
  normalized.normalized_name = normalizeText(cleanedName);
  
  // Store variations if original differs from normalized
  if (normalized.normalized_name !== normalizeText(rawEntity.name)) {
    normalized.metadata.variations.push(normalizeText(rawEntity.name));
  }
  
  // Collect aliases
  if (rawEntity.aliases && Array.isArray(rawEntity.aliases)) {
    normalized.metadata.aliases = rawEntity.aliases.map(alias => ({
      alias: alias.trim(),
      normalized: normalizeText(alias)
    }));
  }
  
  // Classify entity type
  if (classifyType) {
    const classification = classifyEntity(normalized.name);
    normalized.type = classification.type;
    normalized.metadata.classification = {
      type: classification.type,
      confidence: classification.confidence,
      reason: classification.reason
    };
  }
  
  // Add any extra fields from raw entity
  if (rawEntity.extra_fields) {
    normalized.extra_fields = rawEntity.extra_fields;
  }
  
  // Add contact info if available
  if (rawEntity.contact) {
    normalized.contact = {
      email: rawEntity.contact.email || null,
      phone: rawEntity.contact.phone || null,
      address: rawEntity.contact.address || null,
      city: rawEntity.contact.city || null,
      country: rawEntity.contact.country || null
    };
  }
  
  return {
    valid: true,
    data: normalized
  };
}

/**
 * Internal wrapper for applyDictionary - avoid name conflict
 * @param {string} text - Text to clean
 * @param {Object} dictionary - Dictionary object
 * @returns {string} Cleaned text
 */
function applyDictionary_(text, dictionary) {
  if (!text) return text;
  
  let result = text;
  Object.entries(dictionary.replacements || {}).forEach(([key, value]) => {
    const regex = new RegExp(`\\b${key}\\b`, 'gi');
    result = result.replace(regex, value);
  });
  
  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Normalize a batch of raw entities
 * @param {Array<Object>} rawEntities - Array of raw entities
 * @param {Object} options - Processing options
 * @returns {Object} Normalized result with valid and invalid entities
 */
function normalizeBatch(rawEntities = [], options = {}) {
  const result = {
    valid: [],
    invalid: [],
    warnings: [],
    duplicates: [],
    summary: {
      total_input: rawEntities.length,
      valid_count: 0,
      invalid_count: 0,
      duplicate_groups: 0
    }
  };
  
  // Normalize each entity
  rawEntities.forEach((entity, index) => {
    const normalized = normalizeEntity(entity, options);
    
    if (normalized.valid) {
      result.valid.push(normalized.data);
    } else {
      result.invalid.push({
        index,
        entity,
        errors: normalized.errors || [normalized.error]
      });
    }
  });
  
  result.summary.valid_count = result.valid.length;
  result.summary.invalid_count = result.invalid.length;
  
  // Detect duplicate entities
  if (result.valid.length > 0) {
    const duplicates = detectDuplicateEntities(result.valid);
    result.duplicates = duplicates;
    result.summary.duplicate_groups = duplicates.length;
    
    if (duplicates.length > 0) {
      result.warnings.push(
        `Found ${duplicates.length} potential duplicate groups. Review before final import.`
      );
    }
  }
  
  return result;
}

/**
 * Detect duplicate entities based on normalized name similarity
 * @param {Array<Object>} entities - Array of normalized entities
 * @param {number} threshold - Similarity threshold (0-1)
 * @returns {Array<Object>} Array of duplicate groups
 */
function detectDuplicateEntities(entities = [], threshold = 0.85) {
  const duplicates = [];
  const processed = new Set();
  
  for (let i = 0; i < entities.length; i++) {
    if (processed.has(i)) continue;
    
    const entity1 = entities[i];
    const group = [entity1];
    
    for (let j = i + 1; j < entities.length; j++) {
      if (processed.has(j)) continue;
      
      const entity2 = entities[j];
      const similarity = stringSimilarity(
        entity1.normalized_name,
        entity2.normalized_name
      );
      
      if (similarity >= threshold) {
        group.push(entity2);
        processed.add(j);
      }
    }
    
    if (group.length > 1) {
      duplicates.push({
        group_id: generateId('dup'),
        entities: group,
        average_similarity: calculateGroupSimilarity(group),
        confidence: group.length > 2 ? 0.95 : 0.85
      });
      processed.add(i);
    }
  }
  
  return duplicates;
}

/**
 * Calculate average similarity within a group
 * @param {Array<Object>} entities - Entity group
 * @returns {number} Average similarity score
 */
function calculateGroupSimilarity(entities) {
  if (entities.length < 2) return 1;
  
  let total = 0;
  let comparisons = 0;
  
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const similarity = stringSimilarity(
        entities[i].normalized_name,
        entities[j].normalized_name
      );
      total += similarity;
      comparisons++;
    }
  }
  
  return comparisons > 0 ? total / comparisons : 1;
}

/**
 * Organize normalized entities into buckets by type
 * @param {Array<Object>} entities - Normalized entities
 * @returns {Object} Entities grouped by type
 */
function organizeByType(entities = []) {
  return {
    suppliers: entities.filter(e => e.type === 'supplier'),
    financial_entities: entities.filter(e => e.type === 'financial_entity'),
    service_providers: entities.filter(e => e.type === 'service_provider'),
    individuals: entities.filter(e => e.type === 'individual'),
    unknown: entities.filter(e => e.type === 'unknown' || !e.type)
  };
}

/**
 * Find potential aliases across entities
 * @param {Array<Object>} entities - Normalized entities
 * @param {number} threshold - Similarity threshold
 * @returns {Array<Object>} Potential aliases
 */
function findPotentialAliases(entities = [], threshold = 0.75) {
  const aliases = [];
  
  entities.forEach(entity => {
    // Check metadata aliases
    if (entity.metadata.aliases) {
      entity.metadata.aliases.forEach(aliasObj => {
        const similarity = stringSimilarity(
          entity.normalized_name,
          aliasObj.normalized
        );
        
        if (similarity >= threshold && similarity < 1.0) {
          aliases.push({
            entity_id: entity.id,
            entity_name: entity.name,
            alias: aliasObj.alias,
            similarity,
            type: 'explicit'
          });
        }
      });
    }
  });
  
  return aliases;
}

/**
 * Create cleaned output from normalized entities
 * @param {Array<Object>} validEntities - Valid normalized entities
 * @param {string} outputFormat - Format type ('sheets', 'json', 'csv')
 * @returns {Object} Formatted output
 */
function createOutput(validEntities = [], outputFormat = 'json') {
  const organized = organizeByType(validEntities);
  const aliases = findPotentialAliases(validEntities);
  
  const output = {
    metadata: {
      generated_at: new Date().toISOString(),
      total_entities: validEntities.length,
      format: outputFormat,
      by_type: {
        suppliers: organized.suppliers.length,
        financial_entities: organized.financial_entities.length,
        service_providers: organized.service_providers.length,
        individuals: organized.individuals.length,
        unknown: organized.unknown.length
      }
    },
    data: {
      suppliers: organized.suppliers,
      financial_entities: organized.financial_entities,
      service_providers: organized.service_providers,
      individuals: organized.individuals,
      aliases: aliases
    }
  };
  
  if (outputFormat === 'sheets') {
    return formatForGoogleSheets(output);
  } else if (outputFormat === 'csv') {
    return formatForCSV(output);
  }
  
  return output;
}

/**
 * Format output for Google Sheets structure
 * @param {Object} output - Output object
 * @returns {Object} Sheets-formatted output
 */
function formatForGoogleSheets(output) {
  return {
    sheets: {
      entities: {
        headers: ['ID', 'Name', 'Normalized Name', 'Type', 'Status', 'Source', 'Created At'],
        rows: flattenEntitiesForSheets(output.data)
      },
      aliases: {
        headers: ['Entity ID', 'Entity Name', 'Alias', 'Type'],
        rows: output.data.aliases.map(a => [
          a.entity_id,
          a.entity_name,
          a.alias,
          a.type
        ])
      }
    },
    metadata: output.metadata
  };
}

/**
 * Flatten entities for Google Sheets format
 * @param {Object} data - Organized data object
 * @returns {Array<Array>} Array of row arrays
 */
function flattenEntitiesForSheets(data) {
  const rows = [];
  
  const allEntities = [
    ...data.suppliers,
    ...data.financial_entities,
    ...data.service_providers,
    ...data.individuals
  ];
  
  return allEntities.map(entity => [
    entity.id,
    entity.name,
    entity.normalized_name,
    entity.type,
    entity.status,
    entity.source,
    entity.created_at
  ]);
}

/**
 * Format output for CSV
 * @param {Object} output - Output object
 * @returns {string} CSV formatted string
 */
function formatForCSV(output) {
  const headers = 'ID,Name,Normalized Name,Type,Status,Source,Created At';
  
  const allEntities = [
    ...output.data.suppliers,
    ...output.data.financial_entities,
    ...output.data.service_providers,
    ...output.data.individuals
  ];
  
  const rows = allEntities.map(entity => [
    `"${entity.id}"`,
    `"${entity.name.replace(/"/g, '""')}"`,
    `"${entity.normalized_name}"`,
    entity.type,
    entity.status,
    entity.source,
    entity.created_at
  ].join(','));
  
  return [headers, ...rows].join('\n');
}
