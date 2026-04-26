/**
 * CLASSIFIER.JS - Entity classification system
 * 
 * Classifies entities into:
 * - supplier
 * - financial_entity
 * - service_provider
 * - individual
 */

/**
 * Main classification function
 * Determines entity type based on name and keywords
 * @param {string} name - Entity name to classify
 * @returns {Object} Classification result
 */
function classifyEntity(name) {
  if (!name || typeof name !== 'string') {
    return {
      type: 'unknown',
      confidence: 0,
      reason: 'Invalid input'
    };
  }
  
  const normalized = normalizeText(name);
  const keywords = normalizeText(name).split(/\s+/);
  
  // Check financial entity
  const financialMatch = checkFinancialEntity(normalized);
  if (financialMatch.matched) {
    return {
      type: 'financial_entity',
      confidence: financialMatch.confidence,
      reason: financialMatch.reason
    };
  }
  
  // Check service provider
  const serviceMatch = checkServiceProvider(normalized);
  if (serviceMatch.matched) {
    return {
      type: 'service_provider',
      confidence: serviceMatch.confidence,
      reason: serviceMatch.reason
    };
  }
  
  // Check individual (heuristic: 3+ words often indicates individual)
  if (keywords.length >= 3 && !keywords.some(kw => getSupplierKeywords().includes(kw))) {
    return {
      type: 'individual',
      confidence: 0.6,
      reason: 'Multiple words without business indicators'
    };
  }
  
  // Default to supplier
  return {
    type: 'supplier',
    confidence: 0.8,
    reason: 'Default classification'
  };
}

/**
 * Check if entity is a financial entity
 * @param {string} normalized - Normalized entity name
 * @returns {Object} Match result
 */
function checkFinancialEntity(normalized) {
  const keywords = [
    'BANCO',
    'BANK',
    'FINANCIAL',
    'CREDIT',
    'FUND',
    'INVESTMENT',
    'FONDO',
    'CREDITO',
    'INVERSION',
    'COOPERATIVA',
    'AHORRO',
    'PRESTAMO'
  ];
  
  for (const keyword of keywords) {
    if (normalized.includes(keyword)) {
      return {
        matched: true,
        confidence: 0.95,
        reason: `Contains financial keyword: ${keyword}`
      };
    }
  }
  
  return { matched: false };
}

/**
 * Check if entity is a service provider
 * @param {string} normalized - Normalized entity name
 * @returns {Object} Match result
 */
function checkServiceProvider(normalized) {
  const keywords = [
    'EPS',
    'SALUD',
    'HEALTHCARE',
    'HEALTH',
    'MEDICO',
    'MEDICAL',
    'HOSPITAL',
    'CLINIC',
    'CLINICA',
    'SEGUROS',
    'INSURANCE',
    'TRANSPORT',
    'TRANSPORTE',
    'LOGISTICA',
    'LOGISTICS',
    'COURIER',
    'DELIVERY',
    'SERVICIOS',
    'SERVICES',
    'CONSULTING',
    'CONSULTORIA',
    'MAINTENANCE',
    'MANTENIMIENTO',
    'CLEANING',
    'LIMPIEZA',
    'SECURITY',
    'SEGURIDAD',
    'TELECOM',
    'TELEFONICA',
    'INTERNET',
    'UTILITY',
    'SERVICIO PUBLICO'
  ];
  
  for (const keyword of keywords) {
    if (normalized.includes(keyword)) {
      return {
        matched: true,
        confidence: 0.9,
        reason: `Contains service keyword: ${keyword}`
      };
    }
  }
  
  return { matched: false };
}

/**
 * Get all supplier-related keywords for filtering
 * @returns {Array<string>} Supplier keywords
 */
function getSupplierKeywords() {
  return [
    'MANUFACTURING',
    'MANUFACTURA',
    'PRODUCER',
    'PRODUCTOR',
    'DISTRIBUTOR',
    'DISTRIBUIDOR',
    'WHOLESALE',
    'MAYORISTA',
    'RETAIL',
    'MINORISTA',
    'EXPORTER',
    'EXPORTADOR',
    'IMPORTER',
    'IMPORTADOR',
    'SUPPLIER',
    'PROVEEDOR',
    'VENDOR',
    'VENDEDOR',
    'FACTORY',
    'FABRICA',
    'MILL',
    'MOLINO',
    'WAREHOUSE',
    'ALMACEN',
    'PACKAGING',
    'ENVASADO',
    'COMPONENTS',
    'COMPONENTES',
    'RAW',
    'MATERIA',
    'MATERIALS',
    'INDUSTRIAL',
    'INDUSTRIA'
  ];
}

/**
 * Batch classify multiple entities
 * @param {Array<string>} names - Array of entity names
 * @returns {Array<Object>} Array of classification results
 */
function classifyBatch(names = []) {
  return names.map((name, index) => ({
    index,
    name,
    classification: classifyEntity(name)
  }));
}

/**
 * Get statistics about entity types in a batch
 * @param {Array<Object>} classifications - Array from classifyBatch
 * @returns {Object} Statistics
 */
function getClassificationStats(classifications = []) {
  const stats = {
    total: classifications.length,
    by_type: {
      supplier: 0,
      financial_entity: 0,
      service_provider: 0,
      individual: 0,
      unknown: 0
    },
    by_confidence: {
      high: 0,      // >= 0.9
      medium: 0,    // 0.6 - 0.89
      low: 0        // < 0.6
    }
  };
  
  classifications.forEach(item => {
    const type = item.classification.type;
    const confidence = item.classification.confidence;
    
    if (stats.by_type.hasOwnProperty(type)) {
      stats.by_type[type]++;
    }
    
    if (confidence >= 0.9) stats.by_confidence.high++;
    else if (confidence >= 0.6) stats.by_confidence.medium++;
    else stats.by_confidence.low++;
  });
  
  return stats;
}

/**
 * Reclassify entity with manual override
 * @param {string} name - Entity name
 * @param {string} forcedType - Forced classification type
 * @returns {Object} Reclassified entity
 */
function reclassifyEntity(name, forcedType) {
  const validTypes = ['supplier', 'financial_entity', 'service_provider', 'individual'];
  
  if (!validTypes.includes(forcedType)) {
    throw new Error(`Invalid type: ${forcedType}. Must be one of: ${validTypes.join(', ')}`);
  }
  
  return {
    name,
    type: forcedType,
    confidence: 1.0,
    reason: 'Manual override',
    manual_override: true
  };
}

/**
 * Get classification confidence explanation
 * @param {Object} classification - Classification object
 * @returns {string} Human-readable explanation
 */
function explainClassification(classification) {
  const confidenceLevel = 
    classification.confidence >= 0.9 ? 'HIGH' :
    classification.confidence >= 0.6 ? 'MEDIUM' :
    'LOW';
  
  return `Type: ${classification.type} (Confidence: ${confidenceLevel} - ${(classification.confidence * 100).toFixed(0)}%). Reason: ${classification.reason}`;
}
