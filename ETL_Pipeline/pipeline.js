/**
 * PIPELINE.JS - Main ETL orchestration
 * 
 * 4-Layer Pipeline:
 * 1. RAW (input data, untouched)
 * 2. STAGING (cleaning and basic normalization)
 * 3. NORMALIZED (structured entities)
 * 4. OUTPUT (ready for Google Sheets / export)
 */

/**
 * Main ETL Pipeline - process from raw to output
 * @param {Array<Object>} rawData - Raw input data
 * @param {Object} options - Pipeline options
 * @returns {Object} Complete pipeline result with all layers
 */
function runETLPipeline(rawData, options = {}) {
  const {
    outputFormat = 'json',
    detectDuplicates = true,
    validateOutput = true,
    logProgress = true
  } = options;
  
  const pipeline = {
    timestamp: new Date().toISOString(),
    options,
    layers: {
      raw: null,
      staging: null,
      normalized: null,
      output: null
    },
    validations: {
      raw: null,
      normalized: null,
      output: null
    },
    summary: null,
    errors: []
  };
  
  try {
    // Layer 1: RAW
    if (logProgress) console.log('Starting Layer 1: RAW...');
    pipeline.layers.raw = {
      data: rawData,
      count: Array.isArray(rawData) ? rawData.length : 0,
      timestamp: new Date().toISOString()
    };
    
    // Validate raw data
    const rawValidation = validateRawData(rawData);
    pipeline.validations.raw = rawValidation;
    
    if (!rawValidation.valid) {
      pipeline.errors.push('Raw data validation failed');
      return pipeline;
    }
    
    if (logProgress) console.log(`✓ Layer 1 complete: ${pipeline.layers.raw.count} items`);
    
    // Layer 2: STAGING
    if (logProgress) console.log('Starting Layer 2: STAGING...');
    const stagingData = stagingLayer(rawData);
    pipeline.layers.staging = stagingData;
    if (logProgress) console.log(`✓ Layer 2 complete: ${stagingData.cleaned.length} items cleaned`);
    
    // Layer 3: NORMALIZED
    if (logProgress) console.log('Starting Layer 3: NORMALIZED...');
    const normalizationOptions = {
      applyDictionary: true,
      generateNewId: true,
      classifyType: true,
      detectDuplicates
    };
    
    const normalizedResult = normalizationLayer(stagingData.cleaned, normalizationOptions);
    pipeline.layers.normalized = {
      data: normalizedResult.valid,
      invalid: normalizedResult.invalid,
      warnings: normalizedResult.warnings,
      duplicates: normalizedResult.duplicates,
      timestamp: new Date().toISOString(),
      summary: {
        valid: normalizedResult.valid.length,
        invalid: normalizedResult.invalid.length,
        duplicates: normalizedResult.duplicates.length
      }
    };
    
    // Validate normalized data
    const normalizedValidation = validateNormalizedData(normalizedResult.valid);
    pipeline.validations.normalized = normalizedValidation;
    if (logProgress) console.log(`✓ Layer 3 complete: ${normalizedResult.valid.length} normalized entities`);
    
    // Layer 4: OUTPUT
    if (logProgress) console.log(`Starting Layer 4: OUTPUT (format: ${outputFormat})...`);
    const outputData = outputLayer(normalizedResult.valid, outputFormat);
    pipeline.layers.output = outputData;
    
    // Validate output
    if (validateOutput) {
      let outputValidation;
      if (outputFormat === 'sheets') {
        outputValidation = validateSheetsOutput(outputData);
      } else if (outputFormat === 'csv') {
        outputValidation = validateCSVOutput(outputData);
      } else {
        outputValidation = validateJSONOutput(outputData);
      }
      pipeline.validations.output = outputValidation;
    }
    
    if (logProgress) console.log('✓ Layer 4 complete: Output generated');
    
    // Generate summary
    pipeline.summary = generatePipelineSummary(pipeline);
    
  } catch (error) {
    pipeline.errors.push(`Pipeline error: ${error.message}`);
  }
  
  return pipeline;
}

/**
 * Layer 1: RAW - Data stays untouched (validation only)
 * Returns raw data as-is for audit trail
 */
function rawLayer(data) {
  return {
    data,
    count: Array.isArray(data) ? data.length : 0,
    validation: validateRawData(data),
    timestamp: new Date().toISOString()
  };
}

/**
 * Layer 2: STAGING - Initial cleaning and preparation
 * - Remove obviously invalid rows
 * - Basic text cleaning
 * - Remove duplicates at raw level
 */
function stagingLayer(rawData) {
  const result = {
    input_count: rawData.length,
    cleaned: [],
    rejected: [],
    issues: {
      empty_names: 0,
      null_entries: 0,
      whitespace_only: 0,
      duplicates: 0
    },
    timestamp: new Date().toISOString()
  };
  
  const seenNames = new Set();
  
  rawData.forEach((item, index) => {
    // Skip null/undefined
    if (!item || typeof item !== 'object') {
      result.rejected.push({
        index,
        reason: 'Not an object or null'
      });
      result.issues.null_entries++;
      return;
    }
    
    // Ensure name exists
    if (!item.name) {
      result.rejected.push({
        index,
        item,
        reason: 'Missing name'
      });
      result.issues.empty_names++;
      return;
    }
    
    // Trim and check
    const name = String(item.name).trim();
    
    if (!name || /^\s*$/.test(name)) {
      result.rejected.push({
        index,
        item,
        reason: 'Empty or whitespace-only name'
      });
      result.issues.whitespace_only++;
      return;
    }
    
    // Check for duplicates at raw level
    const rawDuplicate = normalizeText(name);
    if (seenNames.has(rawDuplicate)) {
      result.rejected.push({
        index,
        item,
        reason: 'Duplicate of previous entry'
      });
      result.issues.duplicates++;
      return;
    }
    
    seenNames.add(rawDuplicate);
    
    // Add to cleaned data
    result.cleaned.push({
      ...item,
      name: name  // Ensure name is trimmed
    });
  });
  
  return result;
}

/**
 * Layer 3: NORMALIZED - Apply full normalization and classification
 */
function normalizationLayer(stagedData, options) {
  const normalizationResult = normalizeBatch(stagedData, options);
  return normalizationResult;
}

/**
 * Layer 4: OUTPUT - Format for export
 */
function outputLayer(normalizedEntities, format = 'json') {
  return createOutput(normalizedEntities, format);
}

/**
 * Generate comprehensive pipeline summary
 * @param {Object} pipeline - Complete pipeline object
 * @returns {Object} Summary object
 */
function generatePipelineSummary(pipeline) {
  return {
    status: pipeline.errors.length === 0 ? 'success' : 'error',
    timestamp: new Date().toISOString(),
    stages: {
      raw: {
        input_count: pipeline.layers.raw?.count || 0,
        validation_passed: pipeline.validations.raw?.valid || false
      },
      staging: {
        input_count: pipeline.layers.staging?.input_count || 0,
        cleaned_count: pipeline.layers.staging?.cleaned.length || 0,
        rejected_count: pipeline.layers.staging?.rejected.length || 0,
        rejection_rate: pipeline.layers.staging?.input_count > 0 
          ? (pipeline.layers.staging.rejected.length / pipeline.layers.staging.input_count * 100).toFixed(2) + '%'
          : '0%'
      },
      normalized: {
        valid_count: pipeline.layers.normalized?.summary?.valid || 0,
        invalid_count: pipeline.layers.normalized?.summary?.invalid || 0,
        duplicate_groups: pipeline.layers.normalized?.summary?.duplicates || 0,
        validation_passed: pipeline.validations.normalized?.summary?.invalid_count === 0
      },
      output: {
        format: pipeline.options.outputFormat,
        generation_status: pipeline.layers.output ? 'success' : 'pending',
        validation_passed: pipeline.validations.output?.valid !== false
      }
    },
    metrics: {
      total_input: pipeline.layers.raw?.count || 0,
      total_output: pipeline.layers.normalized?.summary?.valid || 0,
      success_rate: pipeline.layers.raw?.count > 0
        ? ((pipeline.layers.normalized?.summary?.valid || 0) / (pipeline.layers.raw.count) * 100).toFixed(2) + '%'
        : '0%',
      processing_time_ms: 'varies'
    },
    errors: pipeline.errors,
    warnings: [
      ...(pipeline.validations.raw?.warnings || []),
      ...(pipeline.validations.normalized?.warnings || []),
      ...(pipeline.validations.output?.warnings || [])
    ]
  };
}

/**
 * Export pipeline result to specific format
 * @param {Object} pipeline - Pipeline result
 * @param {string} format - Export format (json, sheets, csv)
 * @returns {*} Formatted data
 */
function exportPipelineResult(pipeline, format = 'json') {
  if (format === 'json') {
    return JSON.stringify(pipeline, null, 2);
  }
  
  if (format === 'sheets' && pipeline.layers.output?.sheets) {
    return pipeline.layers.output;
  }
  
  if (format === 'csv' && typeof pipeline.layers.output === 'string') {
    return pipeline.layers.output;
  }
  
  return pipeline;
}

/**
 * Get detailed pipeline report
 * @param {Object} pipeline - Pipeline result
 * @returns {string} Human-readable report
 */
function getPipelineReport(pipeline) {
  const lines = [];
  const summary = pipeline.summary;
  
  lines.push('╔════════════════════════════════════════════════════════════╗');
  lines.push('║          ETL PIPELINE EXECUTION REPORT                      ║');
  lines.push('╚════════════════════════════════════════════════════════════╝');
  lines.push('');
  
  lines.push(`Status: ${summary.status.toUpperCase()}`);
  lines.push(`Timestamp: ${summary.timestamp}`);
  lines.push('');
  
  lines.push('═ STAGE BREAKDOWN ═');
  lines.push(`Raw Input: ${summary.stages.raw.input_count} items`);
  lines.push(`Staging: ${summary.stages.staging.cleaned_count} cleaned, ${summary.stages.staging.rejected_count} rejected (${summary.stages.staging.rejection_rate})`);
  lines.push(`Normalized: ${summary.stages.normalized.valid_count} valid, ${summary.stages.normalized.invalid_count} invalid`);
  lines.push(`Duplicates Detected: ${summary.stages.normalized.duplicate_groups} groups`);
  lines.push(`Output Format: ${summary.stages.output.format}`);
  lines.push('');
  
  lines.push('═ METRICS ═');
  lines.push(`Total Input: ${summary.metrics.total_input} items`);
  lines.push(`Total Output: ${summary.metrics.total_output} items`);
  lines.push(`Success Rate: ${summary.metrics.success_rate}`);
  lines.push('');
  
  if (summary.errors.length > 0) {
    lines.push('═ ERRORS ═');
    summary.errors.forEach(err => {
      lines.push(`✗ ${err}`);
    });
    lines.push('');
  }
  
  if (summary.warnings.length > 0) {
    lines.push('═ WARNINGS ═');
    summary.warnings.slice(0, 10).forEach(warn => {
      lines.push(`⚠ ${warn}`);
    });
    if (summary.warnings.length > 10) {
      lines.push(`... and ${summary.warnings.length - 10} more warnings`);
    }
    lines.push('');
  }
  
  lines.push('═ RECOMMENDATIONS ═');
  if (summary.stages.staging.rejection_rate > '50%') {
    lines.push('⚡ High rejection rate in staging - check data quality');
  }
  if (summary.stages.normalized.duplicate_groups > 0) {
    lines.push('⚡ Duplicates detected - manual review recommended');
  }
  if (summary.stages.normalized.invalid_count > 0) {
    lines.push('⚡ Invalid entities found - review before import');
  }
  
  lines.push('');
  lines.push('═══════════════════════════════════════════════════════════');
  
  return lines.join('\n');
}

/**
 * Batch run multiple datasets through the pipeline
 * @param {Array<Array<Object>>} datasets - Multiple datasets to process
 * @param {Object} options - Pipeline options
 * @returns {Array<Object>} Results for each dataset
 */
function runMultiplePipelines(datasets = [], options = {}) {
  return datasets.map((data, index) => ({
    dataset_index: index,
    result: runETLPipeline(data, options)
  }));
}
