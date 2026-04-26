/**
 * TEST_DATA.JS - Sample datasets for testing and demonstration
 */

// ============================================================================
// DATASET 1: Clean Suppliers (Good Quality Data)
// ============================================================================

const SAMPLE_SUPPLIERS_CLEAN = [
  {
    name: 'Plastik Industrial Ltda',
    status: 'active',
    source: 'supplier_db_v2',
    aliases: ['Plásticos Industrial', 'Plastik Prod'],
    contact: {
      email: 'info@plastik.com',
      phone: '+57 1 234 5678',
      city: 'Bogotá',
      country: 'Colombia'
    }
  },
  {
    name: 'Distribuidor Químico Nacional',
    status: 'active',
    source: 'partner_list',
    contact: {
      email: 'sales@dqn.com',
      phone: '+57 2 555 6789',
      city: 'Cali',
      country: 'Colombia'
    }
  },
  {
    name: 'Empaque y Embalaje S.A.',
    status: 'active',
    source: 'supplier_db_v1',
    aliases: ['Empaque SA', 'E&E S.A.']
  },
  {
    name: 'Componentes Electrónicos Worldwide',
    status: 'active',
    source: 'international_suppliers',
    contact: {
      email: 'contact@coew.com',
      city: 'Miami',
      country: 'USA'
    }
  }
];

// ============================================================================
// DATASET 2: Messy Real-World Data (Dirty)
// ============================================================================

const SAMPLE_SUPPLIERS_MESSY = [
  { name: 'plastik industrial ltda' },
  { name: 'PLASTIK INDUSTRIAL LTD' },
  { name: 'Plastik Industrial S.A.' },
  { name: 'EMPRESA DE DISTRIBUCION XYZ SAS' },
  { name: 'empresa de distribucion xyz ltda.' },
  { name: '  espacios en blanco   ' },
  { name: '' },
  { name: 'BANCO INDUSTRIAL COLOMBIANO SA' },
  { name: 'Banco Industrial Colombiano S.A.' },
  { name: 'Juan Carlos García López' },
  { name: 'JUAN CARLOS GARCIA LOPEZ' },
  { name: 'Juan García' },
  { name: 'Clínica del Sur IPS' },
  { name: 'CLINICA DEL SUR' },
  { name: 'EPS SALUD Y VIDA' },
  { name: 'Servicios de Transporte Nacional Inc' },
  { name: 'SERVICIOS DE TRANSPORTE NACIONAL INC.' },
  null,
  { name: null },
  { name: 'María José Rodríguez de la Cruz' },
  { name: '  ' },
  { name: 'Especificaciones Técnicas S&E' },
  { name: 'Especificaciones Tecnicas S & E' }
];

// ============================================================================
// DATASET 3: Mixed Entities (Suppliers + Individuals + Services)
// ============================================================================

const SAMPLE_MIXED_ENTITIES = [
  {
    name: 'EMPRESA MANUFACTURERA DEL NORTE SAS',
    status: 'active',
    source: 'import_2026'
  },
  {
    name: 'Banco de Bogotá',
    status: 'active',
    source: 'financial_list'
  },
  {
    name: 'Roberto González Martínez',
    status: 'active',
    source: 'contact_form'
  },
  {
    name: 'GRUPO LOGÍSTICO NACIONAL',
    status: 'active',
    source: 'logistics_db'
  },
  {
    name: 'María Catalina Vergara Bustamante',
    status: 'pending',
    source: 'website_inquiry'
  },
  {
    name: 'EPS CUIDADOS DE SALUD INTEGRAL',
    status: 'active',
    source: 'insurance_partner'
  },
  {
    name: 'Distribuidora de Productos Químicos San Miguel',
    status: 'active',
    source: 'supplier_network'
  },
  {
    name: 'Carlos Manuel López Mejía',
    status: 'active',
    source: 'business_contact'
  }
];

// ============================================================================
// DATASET 4: With Presentation Data (Products)
// ============================================================================

const SAMPLE_PRODUCTS_WITH_PRESENTATIONS = [
  {
    name: 'Plástico Transparente de 2mm',
    presentation: 'Caja x 200 und',
    status: 'active'
  },
  {
    name: 'Bolsa Empaque Biodegradable',
    presentation: 'Paquete x 500 unidades',
    status: 'active'
  },
  {
    name: 'Tubo PVC Diámetro 2 Pulgadas',
    presentation: 'A partir de 10 unidades',
    status: 'active'
  },
  {
    name: 'Tinta Acrílica Premium',
    presentation: 'Litro x 5',
    status: 'active'
  },
  {
    name: 'Tornillos de Acero Inoxidable',
    presentation: '10-100 kilos',
    status: 'active'
  },
  {
    name: 'Correa Transportadora Industrial',
    presentation: 'Rollo x 50 metros',
    status: 'active'
  },
  {
    name: 'Empaque Blister',
    presentation: '1000-5000 piezas',
    status: 'active'
  }
];

// ============================================================================
// DATASET 5: Edge Cases (Testing Robustness)
// ============================================================================

const SAMPLE_EDGE_CASES = [
  { name: 'A' },  // Very short
  { name: 'ñ' },  // Special character
  { name: 'Ç' },  // Accent mark
  { name: '123' },  // Numbers only
  { name: 'EMPRESA DE PRODUCTOS QUÍMICOS MANUFACTURADOS DISTRIBUIDORA IMPORTADORA Y EXPORTADORA LTDA' },  // Very long
  { name: 'José María García López Rodríguez De La Cruz Martínez' },  // Very long name
  { name: 'Mr. John Smith & Co.' },  // English with special chars
  { name: 'Société Générale de Banque' },  // French
  { name: 'Москов Банк' },  // Cyrillic
  { name: '北京银行' },  // Chinese
  { name: 'رقم بنك' },  // Arabic
  { name: '!@#$%^&*()' },  // Only special characters
  { name: '   \t\n\r   ' },  // Whitespace variations
  { name: 'Empresa\u0000Nula' },  // Null character
  { name: 'empresa   con   espacios   multiples' }  // Multiple spaces
];

// ============================================================================
// DATASET 6: Known Duplicates for Testing
// ============================================================================

const SAMPLE_WITH_KNOWN_DUPLICATES = [
  {
    name: 'PLASTICOS INDUSTRIALES DEL CARIBE SAS',
    aliases: ['Plásticos del Caribe', 'PICSA']
  },
  {
    name: 'Plasticos Industriales del Caribe Ltda',
    aliases: ['Plásticos Ind. Caribe']
  },
  {
    name: 'Plastica Industrial Caribe SA'
  },
  {
    name: 'DISTRIBUCION Y VENTA DE PRODUCTOS QUIMICOS SA',
    aliases: ['Química Distribuidora']
  },
  {
    name: 'Distribución y Venta Productos Químicos Ltda',
    aliases: ['Dist. Química']
  },
  {
    name: 'PRODUCTOS QUIMICOS DISTRIBUCION SAS'
  },
  {
    name: 'Algo Completamente Diferente Inc'
  },
  {
    name: 'Otra Empresa Sin Relación'
  }
];

// ============================================================================
// DATASET 7: Large Dataset (100+ items) for Performance Testing
// ============================================================================

function generateLargeDataset(count = 200) {
  const firstNames = [
    'Juan', 'María', 'Carlos', 'Ana', 'Pedro', 'Rosa',
    'Diego', 'Laura', 'Fernando', 'Sofia', 'Jorge', 'Carmen'
  ];
  
  const lastNames = [
    'García', 'López', 'Rodríguez', 'Martínez', 'Pérez', 'González',
    'Hernández', 'Sanchez', 'Ramirez', 'Torres', 'Vargas', 'Morales'
  ];
  
  const companyTypes = [
    'Distribuidora', 'Manufacturera', 'Comercializadora', 'Proveedora',
    'Industrial', 'Servicios', 'Consultora', 'Importadora', 'Exportadora'
  ];
  
  const legalForms = [
    'SAS', 'S.A.', 'Ltda', 'Ltda.', 'Inc', 'Corp',
    'S.A.C.', 'Hermanos', '& Cia'
  ];
  
  const data = [];
  
  // Generate individual names
  for (let i = 0; i < Math.floor(count * 0.3); i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const extraLastName = Math.random() > 0.5 ? ' ' + lastNames[Math.floor(Math.random() * lastNames.length)] : '';
    
    data.push({
      name: `${firstName} ${lastName}${extraLastName}`,
      status: 'active',
      source: 'contact_' + (Math.floor(i / 10))
    });
  }
  
  // Generate company names
  for (let i = 0; i < Math.floor(count * 0.7); i++) {
    const type = companyTypes[Math.floor(Math.random() * companyTypes.length)];
    const noun = lastNames[Math.floor(Math.random() * lastNames.length)];
    const legal = legalForms[Math.floor(Math.random() * legalForms.length)];
    
    data.push({
      name: `${type} ${noun} ${legal}`,
      status: Math.random() > 0.9 ? 'inactive' : 'active',
      source: 'company_' + (Math.floor(i / 20))
    });
  }
  
  return data.slice(0, count);
}

// ============================================================================
// HELPER: Get Any Dataset
// ============================================================================

function getTestDataset(name) {
  const datasets = {
    'clean': SAMPLE_SUPPLIERS_CLEAN,
    'messy': SAMPLE_SUPPLIERS_MESSY,
    'mixed': SAMPLE_MIXED_ENTITIES,
    'products': SAMPLE_PRODUCTS_WITH_PRESENTATIONS,
    'edge': SAMPLE_EDGE_CASES,
    'duplicates': SAMPLE_WITH_KNOWN_DUPLICATES,
    'large': generateLargeDataset(200)
  };
  
  return datasets[name] || datasets['clean'];
}

// ============================================================================
// TESTING FUNCTIONS
// ============================================================================

/**
 * Test 1: Clean vs Messy Data Comparison
 */
function testCleanVsMessy() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 1: Clean vs Messy Data                    ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  // Process clean data
  console.log('Processing CLEAN dataset...');
  const cleanResult = runETLPipeline(SAMPLE_SUPPLIERS_CLEAN, {
    logProgress: false
  });
  
  // Process messy data
  console.log('Processing MESSY dataset...');
  const messyResult = runETLPipeline(SAMPLE_SUPPLIERS_MESSY, {
    logProgress: false
  });
  
  // Compare
  console.log('\n═ COMPARISON ═');
  console.log(`Clean Input: ${cleanResult.layers.raw.count} → ${cleanResult.layers.normalized.summary.valid} valid`);
  console.log(`Messy Input: ${messyResult.layers.raw.count} → ${messyResult.layers.normalized.summary.valid} valid`);
  console.log(`Clean Success Rate: ${cleanResult.summary.metrics.success_rate}`);
  console.log(`Messy Success Rate: ${messyResult.summary.metrics.success_rate}`);
  
  return { clean: cleanResult, messy: messyResult };
}

/**
 * Test 2: Duplicate Detection
 */
function testDuplicateDetection() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 2: Duplicate Detection                    ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const result = runETLPipeline(SAMPLE_WITH_KNOWN_DUPLICATES, {
    detectDuplicates: true,
    logProgress: false
  });
  
  console.log(`Duplicates Detected: ${result.layers.normalized.duplicates.length}`);
  
  result.layers.normalized.duplicates.forEach((group, idx) => {
    console.log(`\nGroup ${idx + 1}:`);
    group.entities.forEach(entity => {
      console.log(`  • ${entity.name}`);
    });
  });
  
  return result;
}

/**
 * Test 3: Edge Cases
 */
function testEdgeCases() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 3: Edge Cases                             ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const result = runETLPipeline(SAMPLE_EDGE_CASES, {
    logProgress: false
  });
  
  console.log(getPipelineReport(result));
  
  if (result.layers.normalized.invalid.length > 0) {
    console.log('\n═ Invalid Items ═');
    result.layers.normalized.invalid.forEach(invalid => {
      console.log(`Index ${invalid.index}: ${invalid.errors.join(', ')}`);
    });
  }
  
  return result;
}

/**
 * Test 4: Performance Test
 */
function testPerformance() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 4: Performance                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const largeData = generateLargeDataset(500);
  
  console.log(`Processing ${largeData.length} items...`);
  const startTime = new Date().getTime();
  
  const result = runETLPipeline(largeData, {
    detectDuplicates: true,
    logProgress: false
  });
  
  const endTime = new Date().getTime();
  const duration = endTime - startTime;
  
  console.log(`\n═ Performance Metrics ═`);
  console.log(`Total Time: ${duration}ms`);
  console.log(`Items Per Second: ${Math.round(largeData.length / (duration / 1000))}`);
  console.log(`Average Per Item: ${(duration / largeData.length).toFixed(2)}ms`);
  console.log(`Valid Output: ${result.layers.normalized.summary.valid}`);
  console.log(`Duplicates Found: ${result.layers.normalized.summary.duplicates}`);
  
  return result;
}

/**
 * Test 5: Classification
 */
function testClassification() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 5: Entity Classification                  ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const result = runETLPipeline(SAMPLE_MIXED_ENTITIES, {
    logProgress: false
  });
  
  const organized = organizeByType(result.layers.normalized.data);
  
  console.log('═ Classification Breakdown ═');
  console.log(`Suppliers: ${organized.suppliers.length}`);
  organized.suppliers.forEach(e => console.log(`  • ${e.name}`));
  
  console.log(`\nFinancial Entities: ${organized.financial_entities.length}`);
  organized.financial_entities.forEach(e => console.log(`  • ${e.name}`));
  
  console.log(`\nService Providers: ${organized.service_providers.length}`);
  organized.service_providers.forEach(e => console.log(`  • ${e.name}`));
  
  console.log(`\nIndividuals: ${organized.individuals.length}`);
  organized.individuals.forEach(e => console.log(`  • ${e.name}`));
  
  return result;
}

/**
 * Test 6: Presentation Parsing
 */
function testPresentationParsing() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              TEST 6: Presentation Parsing                   ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  SAMPLE_PRODUCTS_WITH_PRESENTATIONS.forEach((product, idx) => {
    console.log(`\n[${idx}] ${product.name}`);
    const parsed = parsePresentation(product.presentation);
    console.log(`    Raw: "${product.presentation}"`);
    console.log(`    Quantity: ${parsed.quantity}`);
    console.log(`    Unit: ${parsed.unit_type}`);
    console.log(`    Packaging: ${parsed.packaging_type}`);
    console.log(`    Confidence: ${(parsed.confidence * 100).toFixed(0)}%`);
  });
  
  return SAMPLE_PRODUCTS_WITH_PRESENTATIONS;
}

/**
 * Run All Tests
 */
function runAllTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║            ETL PIPELINE - COMPREHENSIVE TEST SUITE          ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  const results = {};
  
  try {
    console.log('Starting test suite...\n');
    results.test1 = testCleanVsMessy();
    results.test2 = testDuplicateDetection();
    results.test3 = testEdgeCases();
    results.test4 = testPerformance();
    results.test5 = testClassification();
    results.test6 = testPresentationParsing();
    
    console.log('\n\n' + '='.repeat(70));
    console.log('ALL TESTS COMPLETED SUCCESSFULLY');
    console.log('='.repeat(70));
  } catch (error) {
    console.error('Test failed:', error.message);
    results.error = error.message;
  }
  
  return results;
}
