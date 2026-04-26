/**
 * VALIDATOR.JS - Data validation system
 * 
 * Validates data at each stage of the ETL pipeline:
 * - Raw data validation
 * - Normalized data validation
 * - Output validation
 */

/**
 * Comprehensive validation for normalized entities
 * @param {Array<Object>} entities - Normalized entities to validate
 * @returns {Object} Validation report
 */
function validateNormalizedData(entities = []) {
  const report = {
    valid: [],
    invalid: [],
    warnings: [],
    errors: [],
    summary: {
      total: entities.length,
      valid_count: 0,
      invalid_count: 0,
      warning_count: 0,
      error_count: 0
    }
  };
  
  entities.forEach((entity, index) => {
    const validation = validateEntity(entity);
    
    if (validation.valid) {
      report.valid.push({
        index,
        entity_id: entity.id,
        name: entity.name
      });
    } else {
      report.invalid.push({
        index,
        entity_id: entity.id,
        name: entity.name,
        errors: validation.errors
      });
    }
    
    if (validation.warnings.length > 0) {
      report.warnings.push({
        index,
        entity_id: entity.id,
        name: entity.name,
        warnings: validation.warnings
      });
    }
  });
  
  report.summary.valid_count = report.valid.length;
  report.summary.invalid_count = report.invalid.length;
  report.summary.warning_count = report.warnings.length;
  report.summary.error_count = report.errors.length;
  
  return report;
}

/**
 * Validate a single normalized entity
 * @param {Object} entity - Entity to validate
 * @returns {Object} Validation result
 */
function validateEntity(entity) {
  const errors = [];
  const warnings = [];
  
  // Required fields check
  if (!entity.id || typeof entity.id !== 'string') {
    errors.push('Missing or invalid id');
  }
  
  if (!entity.name || typeof entity.name !== 'string') {
    errors.push('Missing or invalid name');
  }
  
  if (!entity.normalized_name || typeof entity.normalized_name !== 'string') {
    errors.push('Missing or invalid normalized_name');
  }
  
  if (!entity.type) {
    errors.push('Missing entity type');
  } else if (!['supplier', 'financial_entity', 'service_provider', 'individual', 'unknown'].includes(entity.type)) {
    errors.push(`Invalid entity type: ${entity.type}`);
  }
  
  if (!entity.status) {
    errors.push('Missing status');
  } else if (!['active', 'inactive', 'pending', 'archived'].includes(entity.status)) {
    errors.push(`Invalid status: ${entity.status}`);
  }
  
  // Format validation
  if (entity.created_at && !isValidISODate(entity.created_at)) {
    errors.push(`Invalid created_at format: ${entity.created_at}`);
  }
  
  // Warnings
  if (entity.name.length < 3) {
    warnings.push('Very short name (less than 3 characters)');
  }
  
  if (entity.name.length > 255) {
    warnings.push('Name exceeds recommended length (255 chars)');
  }
  
  if (!entity.normalized_name) {
    warnings.push('Empty normalized_name');
  }
  
  if (!entity.metadata) {
    warnings.push('Missing metadata object');
  }
  
  if (entity.type === 'unknown') {
    warnings.push('Entity classified as unknown - may need manual review');
  }
  
  // Consistency checks
  if (entity.normalized_name === '') {
    errors.push('Normalized name cannot be empty after normalization');
  }
  
  if (entity.name === entity.normalized_name) {
    // This might be OK, but check if it looks suspicious
    if (!/^[A-Z0-9\s]+$/.test(entity.normalized_name)) {
      warnings.push('Name appears to already be normalized');
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validate raw input data format
 * @param {*} data - Data to validate
 * @returns {Object} Validation result
 */
function validateRawData(data) {
  const errors = [];
  const warnings = [];
  
  // Check if data is array
  if (!Array.isArray(data)) {
    errors.push('Input data must be an array');
    return { valid: false, errors, warnings };
  }
  
  // Check if array is empty
  if (data.length === 0) {
    errors.push('Input data array is empty');
    return { valid: false, errors, warnings };
  }
  
  // Validate each item
  const itemErrors = [];
  data.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      itemErrors.push(`Row ${index}: Not an object`);
      return;
    }
    
    if (!item.name) {
      itemErrors.push(`Row ${index}: Missing name field`);
    }
  });
  
  if (itemErrors.length > 0) {
    if (itemErrors.length > 10) {
      errors.push(`${itemErrors.length} items have missing name field`);
      warnings.push(...itemErrors.slice(0, 10).map(e => e + ' [truncated]'));
    } else {
      errors.push(...itemErrors);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    item_count: data.length
  };
}

/**
 * Validate duplicate detection results
 * @param {Array<Object>} duplicates - Duplicate groups
 * @returns {Object} Validation report
 */
function validateDuplicateDetection(duplicates = []) {
  const report = {
    duplicate_count: duplicates.length,
    total_entities_in_duplicates: 0,
    high_confidence: 0,
    medium_confidence: 0,
    low_confidence: 0,
    issues: []
  };
  
  duplicates.forEach((group, index) => {
    report.total_entities_in_duplicates += group.entities.length;
    
    if (!group.confidence) {
      report.issues.push(`Group ${index}: Missing confidence score`);
    }
    
    if (group.confidence >= 0.9) {
      report.high_confidence++;
    } else if (group.confidence >= 0.75) {
      report.medium_confidence++;
    } else {
      report.low_confidence++;
    }
    
    if (group.entities.length < 2) {
      report.issues.push(`Group ${index}: Invalid - has less than 2 entities`);
    }
  });
  
  return report;
}

/**
 * Check for consistency in entity batches
 * @param {Array<Object>} entities - Entities to check
 * @returns {Object} Consistency report
 */
function validateConsistency(entities = []) {
  const report = {
    issues: [],
    stats: {
      total: entities.length,
      missing_ids: 0,
      missing_normalized_names: 0,
      inconsistent_types: 0,
      inconsistent_statuses: 0
    }
  };
  
  const types = new Set();
  const statuses = new Set();
  
  entities.forEach((entity, index) => {
    if (!entity.id) {
      report.stats.missing_ids++;
    }
    
    if (!entity.normalized_name) {
      report.stats.missing_normalized_names++;
    }
    
    if (entity.type) types.add(entity.type);
    if (entity.status) statuses.add(entity.status);
    
    // Check type consistency
    if (!['supplier', 'financial_entity', 'service_provider', 'individual', 'unknown'].includes(entity.type)) {
      report.stats.inconsistent_types++;
    }
    
    // Check status consistency
    if (!['active', 'inactive', 'pending', 'archived'].includes(entity.status)) {
      report.stats.inconsistent_statuses++;
    }
  });
  
  if (report.stats.missing_ids > 0) {
    report.issues.push(`${report.stats.missing_ids} entities missing IDs`);
  }
  
  if (report.stats.missing_normalized_names > 0) {
    report.issues.push(`${report.stats.missing_normalized_names} entities missing normalized names`);
  }
  
  report.unique_types = Array.from(types);
  report.unique_statuses = Array.from(statuses);
  
  return report;
}

/**
 * Validate output format for Google Sheets export
 * @param {Object} output - Output object to validate
 * @returns {Object} Validation result
 */
function validateSheetsOutput(output) {
  const errors = [];
  const warnings = [];
  
  if (!output.sheets) {
    errors.push('Missing sheets property');
    return { valid: false, errors };
  }
  
  if (!output.sheets.entities) {
    errors.push('Missing entities sheet');
  } else {
    const { headers, rows } = output.sheets.entities;
    
    if (!Array.isArray(headers)) {
      errors.push('Entities sheet headers must be an array');
    }
    
    if (!Array.isArray(rows)) {
      errors.push('Entities sheet rows must be an array');
    } else if (rows.length === 0) {
      warnings.push('Entities sheet has no data rows');
    }
  }
  
  if (!output.sheets.aliases) {
    errors.push('Missing aliases sheet');
  }
  
  if (!output.metadata) {
    warnings.push('Missing metadata');
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validate CSV output format
 * @param {string} csvString - CSV string to validate
 * @returns {Object} Validation result
 */
function validateCSVOutput(csvString) {
  const errors = [];
  const warnings = [];
  
  if (!csvString || typeof csvString !== 'string') {
    errors.push('CSV output must be a non-empty string');
    return { valid: false, errors };
  }
  
  const lines = csvString.split('\n');
  
  if (lines.length < 2) {
    errors.push('CSV must have at least header and one data row');
  }
  
  const headerRow = lines[0];
  const expectedHeaders = ['ID', 'Name', 'Normalized Name', 'Type', 'Status', 'Source', 'Created At'];
  
  if (!headerRow.includes('ID')) {
    errors.push('Missing ID column in header');
  }
  
  if (!headerRow.includes('Name')) {
    errors.push('Missing Name column in header');
  }
  
  // Check for malformed quotes
  const quoteIssues = (csvString.match(/"/g) || []).length;
  if (quoteIssues % 2 !== 0) {
    warnings.push('Potential quote mismatch in CSV');
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    line_count: lines.length
  };
}

/**
 * Validate JSON output format
 * @param {Object} jsonOutput - JSON object to validate
 * @returns {Object} Validation result
 */
function validateJSONOutput(jsonOutput) {
  const errors = [];
  const warnings = [];
  
  if (!jsonOutput || typeof jsonOutput !== 'object') {
    errors.push('Output must be a valid object');
    return { valid: false, errors };
  }
  
  if (!jsonOutput.metadata) {
    errors.push('Missing metadata object');
  }
  
  if (!jsonOutput.data) {
    errors.push('Missing data object');
  } else {
    const requiredSections = ['suppliers', 'financial_entities', 'service_providers', 'individuals', 'aliases'];
    
    requiredSections.forEach(section => {
      if (!Array.isArray(jsonOutput.data[section])) {
        errors.push(`Missing or invalid ${section} section`);
      }
    });
  }
  
  // Try to serialize to JSON
  try {
    JSON.stringify(jsonOutput);
  } catch (e) {
    errors.push(`JSON serialization error: ${e.message}`);
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Helper: Check if ISO date format is valid
 * @param {string} dateString - Date string
 * @returns {boolean} True if valid ISO date
 */
function isValidISODate(dateString) {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date) && dateString === date.toISOString();
}

/**
 * Generate validation report summary
 * @param {Object} validationReport - Validation report object
 * @returns {string} Summary text
 */
function getValidationSummary(validationReport) {
  const lines = [];
  
  lines.push('=== VALIDATION REPORT ===');
  lines.push(`Total items: ${validationReport.summary?.total || 'N/A'}`);
  lines.push(`Valid: ${validationReport.summary?.valid_count || validationReport.valid?.length || 0}`);
  lines.push(`Invalid: ${validationReport.summary?.invalid_count || validationReport.invalid?.length || 0}`);
  
  if (validationReport.summary?.warning_count > 0) {
    lines.push(`Warnings: ${validationReport.summary.warning_count}`);
  }
  
  if (validationReport.errors && validationReport.errors.length > 0) {
    lines.push('Errors:');
    validationReport.errors.forEach(err => {
      lines.push(`  - ${err}`);
    });
  }
  
  if (validationReport.warnings && validationReport.warnings.length > 0) {
    lines.push('Warnings:');
    validationReport.warnings.slice(0, 5).forEach(warn => {
      lines.push(`  - ${warn}`);
    });
    if (validationReport.warnings.length > 5) {
      lines.push(`  ... and ${validationReport.warnings.length - 5} more`);
    }
  }
  
  return lines.join('\n');
}
