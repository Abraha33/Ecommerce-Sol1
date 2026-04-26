/**
 * EXAMPLES.JS - Complete working examples
 * 
 * Demonstrates how to use the entire ETL pipeline
 */

// ============================================================================
// EXAMPLE 1: Simple Supplier Data Normalization
// ============================================================================

const EXAMPLE_1_RAW_DATA = [
  { name: 'Juan Carlos López García' },
  { name: 'EMPRESA XYZ SAS' },
  { name: 'Banco de Crédito S.A.' },
  { name: 'Clínica del Sur LTDA' },
  { name: '  Espacios en blanco   ' },
  { name: 'Distribuidora ABC' },
  { name: 'EPS Salud Total' },
  { name: 'Transportes Express Inc' }
];

function exampleOne() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 1: Simple Supplier Data Normalization');
  console.log('═══════════════════════════════════════════════════════════');
  
  const result = runETLPipeline(EXAMPLE_1_RAW_DATA, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: true
  });
  
  console.log(getPipelineReport(result));
  console.log('\nOutput Sample:');
  console.log(JSON.stringify(result.layers.normalized?.data?.slice(0, 2), null, 2));
  
  return result;
}

// ============================================================================
// EXAMPLE 2: Complex Real-World Data with Contact Info
// ============================================================================

const EXAMPLE_2_COMPLEX_DATA = [
  {
    name: 'PLASTIK PRODUCTOS IND SAS',
    status: 'active',
    source: 'internal_db',
    aliases: ['Plásticos Industrial', 'Plastik Prod'],
    contact: {
      email: 'info@plastik.com',
      phone: '+57 1 234 5678',
      address: 'Cra 7 #45-89',
      city: 'Bogotá',
      country: 'Colombia'
    }
  },
  {
    name: 'BANCO INDUSTRIAL COLOMBIANO',
    status: 'active',
    source: 'supplier_list',
    contact: {
      email: 'corporate@bic.com',
      phone: '+57 1 500 0000',
      city: 'Medellín',
      country: 'Colombia'
    }
  },
  {
    name: 'Jorge Martín Rodríguez Pérez',
    status: 'pending',
    source: 'website_contact',
    contact: {
      email: 'jorge.martinez@email.com',
      phone: '+57 300 123 4567'
    }
  },
  {
    name: 'Seguros Fidelidad Ltda.',
    status: 'active',
    source: 'partner_list',
    aliases: ['Fidelidad Seguros', 'Seguros Fidelidad']
  },
  {
    name: 'SERVICIOS DE TRANSPORTE EXPRESS LTDA',
    status: 'active',
    source: 'logistics_provider'
  }
];

function exampleTwo() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 2: Complex Real-World Data with Contact Information');
  console.log('═══════════════════════════════════════════════════════════');
  
  const result = runETLPipeline(EXAMPLE_2_COMPLEX_DATA, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: true
  });
  
  console.log(getPipelineReport(result));
  
  // Show organization by type
  const organized = organizeByType(result.layers.normalized?.data || []);
  console.log('\n═ Entities by Type ═');
  console.log(`Suppliers: ${organized.suppliers.length}`);
  console.log(`Financial Entities: ${organized.financial_entities.length}`);
  console.log(`Service Providers: ${organized.service_providers.length}`);
  console.log(`Individuals: ${organized.individuals.length}`);
  
  return result;
}

// ============================================================================
// EXAMPLE 3: Presentation Parsing
// ============================================================================

const EXAMPLE_3_PRESENTATIONS = [
  'Caja x 200 und',
  'Paquete x 50 unidades',
  'Blister de 6',
  'A partir de 10 kilos',
  'Bolsa de 500g',
  'Presentación: Rollo x 100 metros',
  '10-100 unidades',
  'Litro x 5',
  'Mínimo: 50 cajas'
];

function exampleThree() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 3: Presentation Parsing');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const results = parsePresentationBatch(EXAMPLE_3_PRESENTATIONS);
  
  results.forEach((result, index) => {
    console.log(`\n[${index}] Original: "${result.raw}"`);
    console.log(`    Parsed: `, result.parsed);
    console.log(`    Standardized: "${standardizePresentation(result.parsed)}"`);
  });
  
  return results;
}

// ============================================================================
// EXAMPLE 4: Duplicate Detection
// ============================================================================

const EXAMPLE_4_POTENTIAL_DUPLICATES = [
  { name: 'EMPRESA DISTRIBUIDORA ABC LTDA' },
  { name: 'EMPRESA DISTRIBUIDORA ABC SAS' },
  { name: 'Distribuidora ABC Ltda.' },
  { name: 'PRODUCTORA XYZ INDUSTRIAL' },
  { name: 'Productora XYZ Industrial Colombiana' },
  { name: 'COMPANIA TOTALMENTE DIFERENTE' }
];

function exampleFour() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 4: Duplicate Detection');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const result = runETLPipeline(EXAMPLE_4_POTENTIAL_DUPLICATES, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: true
  });
  
  console.log(getPipelineReport(result));
  
  if (result.layers.normalized?.duplicates?.length > 0) {
    console.log('\n═ Duplicate Groups Found ═');
    result.layers.normalized.duplicates.forEach((group, idx) => {
      console.log(`\nGroup ${idx + 1} (Confidence: ${(group.confidence * 100).toFixed(0)}%)`);
      group.entities.forEach(entity => {
        console.log(`  • ${entity.name} (${entity.normalized_name})`);
      });
    });
  }
  
  return result;
}

// ============================================================================
// EXAMPLE 5: CSV Export
// ============================================================================

function exampleFive() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 5: CSV Export');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const result = runETLPipeline(EXAMPLE_2_COMPLEX_DATA, {
    outputFormat: 'csv',
    detectDuplicates: false,
    validateOutput: true,
    logProgress: true
  });
  
  console.log('CSV Output:');
  console.log(result.layers.output);
  
  return result;
}

// ============================================================================
// EXAMPLE 6: Google Sheets Export (Google Apps Script only)
// ============================================================================

function exampleSix() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 6: Google Sheets Export');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  if (typeof SpreadsheetApp === 'undefined') {
    console.log('This example requires Google Apps Script environment');
    console.log('Instructions:');
    console.log('1. Create a Google Sheet');
    console.log('2. Open Extensions > Apps Script');
    console.log('3. Paste all .js files into the project');
    console.log('4. Run this function in Apps Script');
    return null;
  }
  
  // Get the current spreadsheet
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const result = runETLPipeline(EXAMPLE_2_COMPLEX_DATA, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: false
  });
  
  const exportResult = exportToGoogleSheets(ss.getId(), result, {
    clearExisting: true,
    createMissing: true
  });
  
  console.log('Export Result:', exportResult);
  
  // Verify data
  const verification = verifySheetIntegrity(ss.getId());
  console.log('Verification Report:', verification);
  
  return exportResult;
}

// ============================================================================
// EXAMPLE 7: Manual Entity Classification
// ============================================================================

function exampleSeven() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 7: Entity Classification');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const entities = [
    'Banco de Colombia',
    'Productos Plásticos Industrial',
    'José García López',
    'EPS de Salud Integral',
    'Transportes Nacionales'
  ];
  
  const classifications = classifyBatch(entities);
  
  classifications.forEach(item => {
    console.log(`\n"${item.name}"`);
    console.log(`  Type: ${item.classification.type}`);
    console.log(`  Confidence: ${(item.classification.confidence * 100).toFixed(0)}%`);
    console.log(`  Reason: ${item.classification.reason}`);
  });
  
  const stats = getClassificationStats(classifications);
  console.log('\n═ Classification Summary ═');
  console.log(JSON.stringify(stats, null, 2));
  
  return classifications;
}

// ============================================================================
// EXAMPLE 8: Validation Reports
// ============================================================================

function exampleEight() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 8: Comprehensive Validation');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Include some problematic data
  const testData = [
    { name: 'Good Company' },
    { name: '' },  // Empty
    { name: 'Valid Name' },
    null,  // Null
    { name: '   ' },  // Whitespace only
    { name: 'Another Valid One' }
  ];
  
  const result = runETLPipeline(testData, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: false
  });
  
  console.log(getPipelineReport(result));
  
  // Show validation details
  console.log('\n═ Invalid Entities ═');
  result.layers.normalized?.invalid?.forEach(invalid => {
    console.log(`Index ${invalid.index}: ${invalid.errors.join(', ')}`);
  });
  
  return result;
}

// ============================================================================
// UTILITY: Run All Examples
// ============================================================================

function runAllExamples() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║            ETL PIPELINE - COMPLETE EXAMPLES                 ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const examples = [
    { num: 1, fn: exampleOne, name: 'Simple Normalization' },
    { num: 2, fn: exampleTwo, name: 'Complex Real-World Data' },
    { num: 3, fn: exampleThree, name: 'Presentation Parsing' },
    { num: 4, fn: exampleFour, name: 'Duplicate Detection' },
    { num: 5, fn: exampleFive, name: 'CSV Export' },
    { num: 7, fn: exampleSeven, name: 'Entity Classification' },
    { num: 8, fn: exampleEight, name: 'Validation Reports' }
  ];
  
  const results = {};
  
  examples.forEach(example => {
    console.log(`\n\n${'='.repeat(70)}`);
    console.log(`Running Example ${example.num}: ${example.name}`);
    console.log('='.repeat(70));
    
    try {
      results[`example_${example.num}`] = example.fn();
    } catch (error) {
      console.error(`Example ${example.num} failed:`, error.message);
      results[`example_${example.num}`] = { error: error.message };
    }
  });
  
  console.log('\n\n' + '='.repeat(70));
  console.log('ALL EXAMPLES COMPLETED');
  console.log('='.repeat(70));
  
  return results;
}

// ============================================================================
// QUICK START TEMPLATE
// ============================================================================

function quickStart() {
  // 1. Prepare your data
  const myData = [
    { name: 'Company Name', status: 'active' },
    { name: 'Another Company', status: 'active' }
  ];
  
  // 2. Run the pipeline
  const result = runETLPipeline(myData, {
    outputFormat: 'json',
    detectDuplicates: true,
    validateOutput: true,
    logProgress: true
  });
  
  // 3. Check the report
  console.log(getPipelineReport(result));
  
  // 4. Export to sheets (if in Google Apps Script)
  // const exportResult = exportToGoogleSheets(spreadsheetId, result);
  
  // 5. Get the clean data
  const cleanEntities = result.layers.normalized?.data || [];
  return cleanEntities;
}
