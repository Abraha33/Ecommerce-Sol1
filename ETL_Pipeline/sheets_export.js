/**
 * SHEETS_EXPORT.JS - Google Sheets integration (Google Apps Script)
 * 
 * Export normalized data directly to Google Sheets
 * Only works within Google Apps Script environment
 */

/**
 * Export pipeline result to Google Sheets
 * Call this from Google Apps Script (not in browser)
 * @param {string} spreadsheetId - Google Sheets ID
 * @param {Object} pipeline - Pipeline result object
 * @param {Object} options - Export options
 * @returns {Object} Export result
 */
function exportToGoogleSheets(spreadsheetId, pipeline, options = {}) {
  const {
    clearExisting = true,
    createMissing = true
  } = options;
  
  if (typeof SpreadsheetApp === 'undefined') {
    return {
      success: false,
      error: 'This function only works in Google Apps Script environment'
    };
  }
  
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const result = {
      spreadsheet_id: spreadsheetId,
      sheets_created: [],
      rows_written: 0,
      errors: []
    };
    
    // Get organized data
    const normalized = pipeline.layers.normalized?.data || [];
    const organized = organizeByType(normalized);
    
    // Write entities data
    if (createMissing) {
      result.sheets_created.push('entities');
    }
    const entitiesResult = writeEntitiesToSheet(
      ss,
      'entities',
      organized,
      clearExisting
    );
    result.rows_written += entitiesResult.rows;
    if (entitiesResult.error) result.errors.push(entitiesResult.error);
    
    // Write aliases data
    if (createMissing) {
      result.sheets_created.push('aliases');
    }
    const aliasesResult = writeAliasesToSheet(
      ss,
      'aliases',
      organized,
      clearExisting
    );
    result.rows_written += aliasesResult.rows;
    if (aliasesResult.error) result.errors.push(aliasesResult.error);
    
    // Write summary sheet
    if (createMissing) {
      result.sheets_created.push('summary');
    }
    const summaryResult = writeSummaryToSheet(
      ss,
      'summary',
      pipeline.summary,
      clearExisting
    );
    result.rows_written += summaryResult.rows;
    if (summaryResult.error) result.errors.push(summaryResult.error);
    
    result.success = result.errors.length === 0;
    return result;
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to export to Sheets: ${error.message}`
    };
  }
}

/**
 * Write entities to sheets
 * @param {Spreadsheet} ss - Spreadsheet object
 * @param {string} sheetName - Sheet name
 * @param {Object} organized - Organized entities by type
 * @param {boolean} clear - Clear existing data
 * @returns {Object} Write result
 */
function writeEntitiesToSheet(ss, sheetName, organized, clear = true) {
  try {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    } else if (clear) {
      sheet.clear();
    }
    
    // Headers
    const headers = [
      'ID',
      'Name',
      'Normalized Name',
      'Type',
      'Status',
      'Source',
      'Created At'
    ];
    sheet.appendRow(headers);
    
    // Collect all entities
    const allEntities = [
      ...organized.suppliers,
      ...organized.financial_entities,
      ...organized.service_providers,
      ...organized.individuals
    ];
    
    // Write data
    const data = allEntities.map(entity => [
      entity.id,
      entity.name,
      entity.normalized_name,
      entity.type,
      entity.status,
      entity.source || 'import',
      entity.created_at
    ]);
    
    if (data.length > 0) {
      sheet.getRange(2, 1, data.length, data[0].length).setValues(data);
    }
    
    // Format header
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#4285F4');
    headerRange.setFontColor('white');
    
    // Auto-resize columns
    sheet.autoResizeColumns(1, headers.length);
    
    return {
      rows: data.length + 1,  // Include header
      error: null
    };
  } catch (error) {
    return {
      rows: 0,
      error: `Failed to write entities: ${error.message}`
    };
  }
}

/**
 * Write aliases to sheet
 * @param {Spreadsheet} ss - Spreadsheet object
 * @param {string} sheetName - Sheet name
 * @param {Object} organized - Organized entities by type
 * @param {boolean} clear - Clear existing data
 * @returns {Object} Write result
 */
function writeAliasesToSheet(ss, sheetName, organized, clear = true) {
  try {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    } else if (clear) {
      sheet.clear();
    }
    
    // Headers
    const headers = ['Entity ID', 'Entity Name', 'Alias', 'Normalized Alias', 'Type'];
    sheet.appendRow(headers);
    
    // Collect all aliases
    const allAliases = [];
    const allEntities = [
      ...organized.suppliers,
      ...organized.financial_entities,
      ...organized.service_providers,
      ...organized.individuals
    ];
    
    allEntities.forEach(entity => {
      if (entity.metadata && entity.metadata.aliases) {
        entity.metadata.aliases.forEach(aliasObj => {
          allAliases.push({
            entity_id: entity.id,
            entity_name: entity.name,
            alias: aliasObj.alias,
            normalized: aliasObj.normalized,
            type: 'alternate'
          });
        });
      }
    });
    
    // Write data
    const data = allAliases.map(alias => [
      alias.entity_id,
      alias.entity_name,
      alias.alias,
      alias.normalized,
      alias.type
    ]);
    
    if (data.length > 0) {
      sheet.getRange(2, 1, data.length, data[0].length).setValues(data);
    }
    
    // Format header
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#34A853');
    headerRange.setFontColor('white');
    
    sheet.autoResizeColumns(1, headers.length);
    
    return {
      rows: data.length + 1,
      error: null
    };
  } catch (error) {
    return {
      rows: 0,
      error: `Failed to write aliases: ${error.message}`
    };
  }
}

/**
 * Write summary stats to sheet
 * @param {Spreadsheet} ss - Spreadsheet object
 * @param {string} sheetName - Sheet name
 * @param {Object} summary - Pipeline summary
 * @param {boolean} clear - Clear existing data
 * @returns {Object} Write result
 */
function writeSummaryToSheet(ss, sheetName, summary, clear = true) {
  try {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    } else if (clear) {
      sheet.clear();
    }
    
    const data = [
      ['ETL Pipeline Execution Report'],
      [],
      ['Status', summary.status],
      ['Timestamp', summary.timestamp],
      [],
      ['Stage', 'Input', 'Output', 'Rejection Rate'],
      ['Staging', summary.stages.staging.input_count, summary.stages.staging.cleaned_count, summary.stages.staging.rejection_rate],
      ['Normalized', summary.stages.normalized.valid_count, summary.stages.normalized.valid_count, '0%'],
      ['Invalid Entities', summary.stages.normalized.invalid_count, '', ''],
      ['Duplicate Groups', summary.stages.normalized.duplicate_groups, '', ''],
      [],
      ['Metrics', 'Value'],
      ['Total Input', summary.metrics.total_input],
      ['Total Output', summary.metrics.total_output],
      ['Success Rate', summary.metrics.success_rate]
    ];
    
    sheet.getRange(1, 1, data.length, 2).setValues(data);
    
    // Format title
    sheet.getRange(1, 1).setFontSize(14).setFontWeight('bold');
    
    // Format section headers
    sheet.getRange(3, 1, 1, 2).setBackground('#E8F0FE');
    sheet.getRange(6, 1, 1, 4).setBackground('#E8F0FE');
    sheet.getRange(12, 1, 1, 2).setBackground('#E8F0FE');
    
    sheet.autoResizeColumns(1, 4);
    
    return {
      rows: data.length,
      error: null
    };
  } catch (error) {
    return {
      rows: 0,
      error: `Failed to write summary: ${error.message}`
    };
  }
}

/**
 * Create a new Google Sheet with ETL data
 * @param {string} fileName - Name for new sheet
 * @param {Object} pipeline - Pipeline result
 * @returns {Object} Creation result
 */
function createNewSheetWithData(fileName, pipeline) {
  try {
    const ss = SpreadsheetApp.create(fileName);
    const result = exportToGoogleSheets(ss.getId(), pipeline, {
      clearExisting: false,
      createMissing: true
    });
    
    result.spreadsheet_url = ss.getUrl();
    return result;
  } catch (error) {
    return {
      success: false,
      error: `Failed to create sheet: ${error.message}`
    };
  }
}

/**
 * Get data from a Google Sheet for verification
 * @param {string} spreadsheetId - Google Sheets ID
 * @param {string} sheetName - Sheet name to read
 * @returns {Object} Sheet data
 */
function readSheetData(spreadsheetId, sheetName) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      return {
        success: false,
        error: `Sheet "${sheetName}" not found`
      };
    }
    
    const range = sheet.getDataRange();
    const values = range.getValues();
    const headers = values[0];
    const rows = values.slice(1);
    
    return {
      success: true,
      sheet_name: sheetName,
      headers,
      rows,
      total_rows: rows.length
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to read sheet: ${error.message}`
    };
  }
}

/**
 * Verify data integrity in Google Sheets
 * @param {string} spreadsheetId - Google Sheets ID
 * @returns {Object} Verification report
 */
function verifySheetIntegrity(spreadsheetId) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const report = {
      spreadsheet_id: spreadsheetId,
      sheets: {},
      total_entities: 0,
      issues: []
    };
    
    const entityData = readSheetData(spreadsheetId, 'entities');
    if (entityData.success) {
      report.sheets.entities = {
        rows: entityData.total_rows,
        verified: true
      };
      report.total_entities = entityData.total_rows;
      
      // Check for duplicates in ID column
      const ids = entityData.rows.map(row => row[0]);
      const uniqueIds = new Set(ids);
      if (uniqueIds.size !== ids.length) {
        report.issues.push('Duplicate IDs found in entities sheet');
      }
    } else {
      report.sheets.entities = { error: entityData.error };
    }
    
    const aliasData = readSheetData(spreadsheetId, 'aliases');
    if (aliasData.success) {
      report.sheets.aliases = {
        rows: aliasData.total_rows,
        verified: true
      };
    } else {
      report.sheets.aliases = { error: aliasData.error };
    }
    
    report.integrity_verified = report.issues.length === 0;
    return report;
  } catch (error) {
    return {
      success: false,
      error: `Failed to verify: ${error.message}`
    };
  }
}
