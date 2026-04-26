/**
 * QUICK_START.JS - Copy this to get started immediately
 * 
 * This file contains ready-to-use templates for the most common tasks.
 * Just customize the data variable and run!
 */

// ============================================================================
// TEMPLATE 1: Basic Data Cleaning
// ============================================================================

function template1_basicCleaning() {
  // 1. Your data here
  const myData = [
    { name: 'COMPANY ABC SAS' },
    { name: 'Juan García López' },
    { name: 'Banco de Colombia' }
  ];
  
  // 2. Run pipeline
  const result = runETLPipeline(myData, {
    outputFormat: 'json',
    logProgress: true
  });
  
  // 3. Get results
  const cleanData = result.layers.normalized.data;
  console.log('Clean Data:', cleanData);
  
  // 4. View report
  console.log(getPipelineReport(result));
}

// ============================================================================
// TEMPLATE 2: Find Duplicates
// ============================================================================

function template2_findDuplicates() {
  const myData = [
    { name: 'Empresa ABC SAS' },
    { name: 'Empresa ABC Ltda' },
    { name: 'Empresa ABC Inc' },
    { name: 'Company XYZ' }
  ];
  
  const result = runETLPipeline(myData, {
    detectDuplicates: true,
    logProgress: false
  });
  
  // Show duplicates
  if (result.layers.normalized.duplicates.length > 0) {
    console.log('Duplicates Found:');
    result.layers.normalized.duplicates.forEach((group, idx) => {
      console.log(`\nGroup ${idx + 1}:`);
      group.entities.forEach(e => {
        console.log(`  - ${e.name}`);
      });
    });
  } else {
    console.log('No duplicates found');
  }
}

// ============================================================================
// TEMPLATE 3: Export to Google Sheets
// ============================================================================

function template3_exportToSheets() {
  // Get current spreadsheet
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Your data
  const myData = [
    { name: 'Supplier A', status: 'active' },
    { name: 'Supplier B', status: 'active' }
  ];
  
  // Process
  const result = runETLPipeline(myData);
  
  // Export
  const exportResult = exportToGoogleSheets(ss.getId(), result);
  
  if (exportResult.success) {
    console.log('✓ Data exported successfully!');
    console.log('Sheets created:', exportResult.sheets_created);
    console.log('Rows written:', exportResult.rows_written);
  } else {
    console.log('✗ Export failed:', exportResult.error);
  }
}

// ============================================================================
// TEMPLATE 4: Read Sheet → Clean → Export
// ============================================================================

function template4_readCleanExport() {
  // Read from sheet
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('input');
  const data = sheet.getDataRange().getValues();
  
  // Convert to objects
  const headers = data[0];
  const myData = data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
  
  // Clean
  const result = runETLPipeline(myData, {
    detectDuplicates: true
  });
  
  // Export
  exportToGoogleSheets(ss.getId(), result);
  
  console.log('Done! Check your sheets.');
}

// ============================================================================
// TEMPLATE 5: Classify Entities
// ============================================================================

function template5_classifyEntities() {
  const names = [
    'Banco de Colombia',
    'Productos ABC',
    'EPS Salud Total',
    'María García López'
  ];
  
  console.log('Classification Results:\n');
  
  names.forEach(name => {
    const classification = classifyEntity(name);
    console.log(`"${name}"`);
    console.log(`  → Type: ${classification.type}`);
    console.log(`  → Confidence: ${(classification.confidence * 100).toFixed(0)}%`);
  });
}

// ============================================================================
// TEMPLATE 6: Parse Product Info
// ============================================================================

function template6_parseProducts() {
  const presentations = [
    'Caja x 200 und',
    'Bolsa de 500g',
    'A partir de 10 kilos',
    '10-100 unidades'
  ];
  
  console.log('Parsed Presentations:\n');
  
  presentations.forEach(text => {
    const parsed = parsePresentation(text);
    console.log(`"${text}"`);
    console.log(`  Quantity: ${parsed.quantity}`);
    console.log(`  Unit: ${parsed.unit_type}`);
    console.log(`  Packaging: ${parsed.packaging_type}`);
    console.log(`  Confidence: ${(parsed.confidence * 100).toFixed(0)}%\n`);
  });
}

// ============================================================================
// TEMPLATE 7: Validate Your Data
// ============================================================================

function template7_validateData() {
  const myData = [
    { name: 'Good Company' },
    { name: '' },  // Bad
    { name: 'Another Good One' },
    null,  // Bad
    { name: '   ' }  // Bad
  ];
  
  const validation = validateRawData(myData);
  
  console.log(`Valid: ${validation.valid}`);
  console.log(`Items: ${validation.item_count}`);
  
  if (!validation.valid) {
    console.log('Errors:');
    validation.errors.forEach(e => console.log(`  ✗ ${e}`));
  }
  
  if (validation.warnings.length > 0) {
    console.log('Warnings:');
    validation.warnings.forEach(w => console.log(`  ⚠ ${w}`));
  }
}

// ============================================================================
// TEMPLATE 8: Get Statistics
// ============================================================================

function template8_statistics() {
  const myData = [
    { name: 'Empresa ABC' },
    { name: 'Banco XYZ' },
    { name: 'Juan García' },
    { name: 'EPS Salud' }
  ];
  
  const result = runETLPipeline(myData);
  const summary = result.summary;
  
  console.log('═ PIPELINE SUMMARY ═');
  console.log(`Status: ${summary.status}`);
  console.log(`Input: ${summary.metrics.total_input}`);
  console.log(`Output: ${summary.metrics.total_output}`);
  console.log(`Success Rate: ${summary.metrics.success_rate}`);
  console.log(`Duplicates: ${summary.stages.normalized.duplicate_groups}`);
}

// ============================================================================
// TEMPLATE 9: Batch Process Large Dataset
// ============================================================================

function template9_batchProcess() {
  const allData = [
    // Your 1000+ items here
  ];
  
  const batchSize = 500;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  for (let i = 0; i < allData.length; i += batchSize) {
    const batch = allData.slice(i, i + batchSize);
    console.log(`Processing batch ${Math.floor(i / batchSize) + 1}...`);
    
    const result = runETLPipeline(batch);
    exportToGoogleSheets(ss.getId(), result);
    
    // Wait between batches
    Utilities.sleep(1000);
  }
  
  console.log('All batches processed!');
}

// ============================================================================
// TEMPLATE 10: Schedule Automatic Processing
// ============================================================================

/**
 * This function will run automatically
 * Set up a trigger: Triggers → Create new trigger
 * - Function: scheduledProcessing
 * - Frequency: Day timer / Hour timer
 */

function scheduledProcessing() {
  // Fetch data from your source
  const data = []; // Your data here
  
  // Process
  const result = runETLPipeline(data);
  
  // Export
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  exportToGoogleSheets(ss.getId(), result);
  
  // Log
  console.log('Scheduled processing completed at ' + new Date());
}

// ============================================================================
// HELPER: Copy any template above to use it
// ============================================================================

/**
 * Example: To use Template 1
 * 1. Copy the template function above
 * 2. Click Run button
 * 3. Check Execution log for results
 */

// Step 1: Uncomment one of these to run

// template1_basicCleaning();
// template2_findDuplicates();
// template3_exportToSheets();
// template5_classifyEntities();
// template6_parseProducts();
// template7_validateData();
// template8_statistics();

// ============================================================================
// CUSTOM TEMPLATE: Modify and use
// ============================================================================

function myCustomPipeline() {
  // TODO: Replace with your data
  const myData = [
    { name: 'Your Company 1', status: 'active' },
    { name: 'Your Company 2', status: 'active' }
  ];
  
  // TODO: Customize options
  const options = {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: true
  };
  
  // Run pipeline
  const result = runETLPipeline(myData, options);
  
  // TODO: Process results as needed
  const cleaned = result.layers.normalized.data;
  const duplicates = result.layers.normalized.duplicates;
  const warnings = result.layers.normalized.warnings;
  
  // Show results
  console.log('Results:', cleaned);
  console.log('Report:', getPipelineReport(result));
  
  // TODO: Export if needed
  // exportToGoogleSheets(spreadsheetId, result);
  
  return result;
}

// ============================================================================
// RUN YOUR CUSTOM TEMPLATE
// ============================================================================

// myCustomPipeline();
