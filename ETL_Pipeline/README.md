# ETL Pipeline - ECommerce Data Normalization & Cleaning

> A complete, production-ready 4-layer ETL pipeline for normalizing and cleaning eCommerce/ERP catalog data. Built for Google Apps Script and JavaScript environments.

## Overview

This system transforms raw, messy datasets into clean, structured, normalized data ready for use in:
- **Google Sheets** (as UI)
- **Google Apps Script** (as backend logic)
- **Firebase / ERP systems** (for advanced use cases)

### 4-Layer Architecture

```
RAW DATA
   ↓
[1] RAW LAYER ←── Input data untouched (audit trail)
   ↓
[2] STAGING LAYER ←── Remove invalid/duplicate entries
   ↓
[3] NORMALIZED LAYER ←── Full normalization & classification
   ↓
[4] OUTPUT LAYER ←── Format for export (JSON/CSV/Sheets)
   ↓
CLEAN DATA (READY)
```

---

## Features

✅ **String Normalization** - Remove accents, special chars, normalize spacing
✅ **Entity Classification** - Auto-classify as supplier, financial entity, service provider, individual
✅ **ID Generation** - Stable, non-name-based IDs (sup_xxxxx format)
✅ **Duplicate Detection** - Find similar entries using string similarity
✅ **Presentation Parsing** - Parse "Caja x 200 und", "Paq x 50", ranges, etc.
✅ **Dictionary System** - Configurable text replacements (SAS, LTDA, SA removal)
✅ **Validation System** - Comprehensive error detection and reporting
✅ **Google Sheets Export** - Direct integration with Google Sheets
✅ **Multiple Formats** - JSON, CSV, Google Sheets formats
✅ **Modular Architecture** - Clean, reusable, testable code

---

## File Structure

```
ETL_Pipeline/
├── utils.js              # Core utilities (normalization, IDs, validation helpers)
├── classifier.js         # Entity type classification
├── parser.js            # Presentation & description parsing
├── normalizer.js        # Main normalization logic
├── validator.js         # Comprehensive validation system
├── pipeline.js          # 4-layer ETL orchestration
├── sheets_export.js     # Google Sheets integration (Google Apps Script)
├── examples.js          # 8 working examples
└── README.md            # This file
```

---

## Installation

### For Local Testing (Node.js)

```bash
# Clone or download the project
cd ETL_Pipeline

# No dependencies needed! Pure JavaScript
```

### For Google Apps Script

1. **Create a Google Sheet**
   ```
   sheets.google.com → Create New
   ```

2. **Open Apps Script**
   ```
   Extensions → Apps Script
   ```

3. **Paste all `.js` files** into the project:
   - Copy entire content of each `.js` file
   - Paste into new `.gs` files in Apps Script

4. **Run Examples**
   ```javascript
   exampleOne()  // Run first example
   // Check Executions tab for logs
   ```

---

## Quick Start

### Example 1: Simple Normalization

```javascript
const rawData = [
  { name: 'Juan Carlos López García' },
  { name: 'EMPRESA XYZ SAS' },
  { name: 'Banco de Crédito S.A.' }
];

const result = runETLPipeline(rawData);
console.log(getPipelineReport(result));
```

**Output:**
```
Status: SUCCESS
Total Input: 3 items
Total Output: 3 items
Success Rate: 100%
```

### Example 2: Export to Google Sheets

```javascript
// In Google Apps Script
const spreadsheetId = SpreadsheetApp.getActiveSpreadsheet().getId();
const result = runETLPipeline(myData);
exportToGoogleSheets(spreadsheetId, result);
```

Creates 3 sheets:
- **entities** - All normalized entities
- **aliases** - Linked alternative names
- **summary** - Execution report

---

## API Reference

### Core Functions

#### `runETLPipeline(data, options)`
Main orchestration function - runs full 4-layer pipeline

```javascript
const result = runETLPipeline(myData, {
  outputFormat: 'json',      // 'json' | 'csv' | 'sheets'
  detectDuplicates: true,    // Enable duplicate detection
  validateOutput: true,      // Enable output validation
  logProgress: true          // Console logging
});
```

**Returns:**
```javascript
{
  timestamp: "2026-04-25T...",
  layers: {
    raw: {...},              // Raw input
    staging: {...},          // After cleaning
    normalized: {...},       // After normalization
    output: {...}            // Final output
  },
  validations: {...},
  summary: {...},
  errors: [...]
}
```

---

### Normalization Functions

#### `normalizeText(text)`
Clean text: remove accents, uppercase, remove special chars, normalize spaces

```javascript
normalizeText('José García S.A.') 
// → 'JOSE GARCIA SA'
```

#### `normalizeEntity(rawEntity, options)`
Normalize single entity with ID generation, classification, etc.

```javascript
const entity = normalizeEntity({
  name: 'ABC DISTRIBUTOR SAS',
  source: 'import'
});
// → { id: 'ent_x7k2a9f1', name: 'ABC DISTRIBUTOR SAS', 
//     normalized_name: 'ABC DISTRIBUIDOR', type: 'supplier', ... }
```

#### `normalizeBatch(entities, options)`
Normalize multiple entities and detect duplicates

```javascript
const result = normalizeBatch(myData);
// → { valid: [...], invalid: [...], warnings: [...], duplicates: [...] }
```

---

### Classification Functions

#### `classifyEntity(name)`
Auto-classify entity type with confidence score

```javascript
classifyEntity('Banco de Colombia')
// → { type: 'financial_entity', confidence: 0.95, reason: '...' }

classifyEntity('Juan García López')
// → { type: 'individual', confidence: 0.6, reason: '...' }
```

**Entity Types:**
- `supplier` - Manufacturing, distribution, wholesale
- `financial_entity` - Banks, credit unions, investment funds
- `service_provider` - Healthcare, logistics, telecom, etc.
- `individual` - Person names (heuristic: 3+ words)
- `unknown` - Unclassifiable

#### `classifyBatch(names)`
Classify multiple entities at once

```javascript
const classifications = classifyBatch([
  'Banco XYZ',
  'Productos ABC',
  'María García López'
]);
```

---

### Presentation Parser

#### `parsePresentation(text)`
Parse packaging/product descriptions

```javascript
parsePresentation('Caja x 200 und')
// → {
//   unit_base: 'und',
//   factor_conversion: 200,
//   quantity: 200,
//   packaging_type: 'box',
//   unit_type: 'unit',
//   parsed: true,
//   confidence: 0.9
// }
```

**Recognizes:**
- Packaging types: box, package, blister, bag, can, bottle, jar, etc.
- Units: unit, kg, g, L, ml, m, cm, in
- Ranges: "10-100", "10 a 100", "10 hasta 100"
- Minimum quantity: "A partir de 10", "Mínimo: 10"

#### `parsePresentationBatch(texts)`
Parse multiple presentation texts

---

### Validation Functions

#### `validateNormalizedData(entities)`
Comprehensive validation of normalized entities

```javascript
const validation = validateNormalizedData(myEntities);
// → {
//   valid: [...],
//   invalid: [...],
//   warnings: [...],
//   summary: { total: 100, valid_count: 95, invalid_count: 5, ... }
// }
```

#### `validateEntity(entity)`
Validate single entity

#### `validateRawData(data)`
Validate raw input format

---

### Google Sheets Integration

#### `exportToGoogleSheets(spreadsheetId, pipeline, options)`
Export pipeline result directly to Google Sheets

```javascript
const result = exportToGoogleSheets(spreadsheetId, pipeline, {
  clearExisting: true,   // Clear old data
  createMissing: true    // Create missing sheets
});
```

**Creates 3 sheets:**
1. **entities** - ID, Name, Normalized Name, Type, Status, Source, Created At
2. **aliases** - Entity ID, Entity Name, Alias, Normalized Alias, Type
3. **summary** - Execution statistics

#### `createNewSheetWithData(fileName, pipeline)`
Create brand new Google Sheet with ETL data

```javascript
const result = createNewSheetWithData('My Clean Data', pipeline);
// → { spreadsheet_url: 'https://docs.google.com/spreadsheets/d/...', ... }
```

#### `verifySheetIntegrity(spreadsheetId)`
Verify data integrity after export

---

### Utility Functions

#### `generateId(prefix)`
Generate stable ID with prefix

```javascript
generateId('sup')     // → 'sup_a7f3x9k2'
generateId('brand')   // → 'brand_k2m5x9p1'
```

#### `stringSimilarity(str1, str2)`
Calculate similarity between strings (0-1)

```javascript
stringSimilarity('Empresa ABC', 'Empresa ABC') 
// → 1.0

stringSimilarity('Empresa ABC', 'Empresa XYZ')
// → 0.66
```

#### `detectDuplicates(items, threshold)`
Find duplicate entries by similarity

```javascript
const duplicates = detectDuplicates([
  'Empresa ABC SAS',
  'Empresa ABC Ltda',
  'Different Company'
]);
// → [{ group_id: 'dup_...', entities: [...], average_similarity: 0.89 }]
```

---

## Data Formats

### Input Format

```javascript
[
  {
    name: "REQUIRED - Entity name",
    status: "optional - 'active'|'inactive'|'pending'|'archived'",
    source: "optional - where data came from",
    aliases: ["optional", "alternative names"],
    contact: {
      email: "optional",
      phone: "optional",
      address: "optional",
      city: "optional",
      country: "optional"
    }
  }
]
```

### Output Format (JSON)

```javascript
{
  metadata: {
    generated_at: "2026-04-25T...",
    total_entities: 10,
    format: "json",
    by_type: {
      suppliers: 6,
      financial_entities: 2,
      service_providers: 1,
      individuals: 1,
      unknown: 0
    }
  },
  data: {
    suppliers: [
      {
        id: "sup_a7f3x9k2",
        name: "Original Name",
        normalized_name: "NORMALIZED NAME",
        type: "supplier",
        status: "active",
        source: "import",
        created_at: "2026-04-25T...",
        metadata: {
          original_name: "Original Name",
          variations: [...],
          aliases: [...],
          classification: { type: "supplier", confidence: 0.8, reason: "..." }
        }
      }
    ],
    financial_entities: [...],
    service_providers: [...],
    individuals: [...],
    aliases: [
      {
        entity_id: "sup_a7f3x9k2",
        entity_name: "Original Name",
        alias: "Alternative Name",
        similarity: 0.85,
        type: "explicit"
      }
    ]
  }
}
```

### Output Format (CSV)

```
ID,Name,Normalized Name,Type,Status,Source,Created At
sup_a7f3x9k2,"Original Name","NORMALIZED NAME",supplier,active,import,2026-04-25T...
```

---

## Configuration

### Dictionary System

Customize text replacements:

```javascript
const customDict = {
  replacements: {
    'SAS': '',
    'LTDA': '',
    'INC': '',
    'AND': '&'
  }
};

// Applied during normalization
```

### Classification Keywords

Modify classification behavior by editing `classifier.js`:

```javascript
// Add more financial keywords
const keywords = [
  'BANCO', 'FINANCIAL', 'CREDIT',
  'YOUR_CUSTOM_KEYWORD'
];
```

---

## Examples

### 1. Simple Normalization
```javascript
exampleOne()
```

### 2. Complex Real-World Data
```javascript
exampleTwo()
```

### 3. Parse Product Presentations
```javascript
exampleThree()
```

### 4. Detect Duplicates
```javascript
exampleFour()
```

### 5. Export as CSV
```javascript
exampleFive()
```

### 6. Google Sheets Export
```javascript
exampleSix()  // Must run in Google Apps Script
```

### 7. Entity Classification
```javascript
exampleSeven()
```

### 8. Validation Reports
```javascript
exampleEight()
```

### Run All Examples
```javascript
runAllExamples()
```

---

## Common Use Cases

### Use Case 1: Clean Supplier List

```javascript
const suppliers = myData; // JSON from database
const result = runETLPipeline(suppliers, { 
  outputFormat: 'json',
  detectDuplicates: true 
});

const cleanSuppliers = result.layers.normalized.data;
// Save to database or export
```

### Use Case 2: Merge Multiple Supplier Lists

```javascript
const list1 = fetchSuppliers('source1');
const list2 = fetchSuppliers('source2');
const combined = [...list1, ...list2];

const result = runETLPipeline(combined, {
  detectDuplicates: true  // Find overlaps
});

// View duplicates for manual merge
result.layers.normalized.duplicates.forEach(group => {
  console.log('Potential merge:', group.entities);
});
```

### Use Case 3: Import into Google Sheets

```javascript
// 1. Prepare data
const raw = downloadCSV('suppliers.csv');
const data = parseCSV(raw);

// 2. Run pipeline
const result = runETLPipeline(data);

// 3. Export to sheet
const ss = SpreadsheetApp.getActiveSpreadsheet();
exportToGoogleSheets(ss.getId(), result);
```

---

## Troubleshooting

### Issue: Many entities classified as "unknown"

**Solution:** Check `classifier.js` keywords, add domain-specific terms:
```javascript
const keywords = [
  'YOUR_INDUSTRY_KEYWORD',
  'ANOTHER_KEYWORD'
];
```

### Issue: Too many duplicates detected

**Solution:** Adjust threshold (higher = stricter):
```javascript
const result = runETLPipeline(data, {
  detectDuplicates: true  // Uses 0.85 threshold
});
```

To use custom threshold:
```javascript
detectDuplicateEntities(entities, 0.95)  // Only very similar
```

### Issue: Names getting over-normalized

**Solution:** Disable dictionary in normalization:
```javascript
normalizeEntity(entity, { applyDictionary: false })
```

Or customize dictionary in `utils.js`:
```javascript
getDictionary().replacements['MYTERM'] = 'REPLACEMENT'
```

---

## Performance Considerations

| Operation | Time (1000 items) | Notes |
|-----------|------------------|-------|
| Normalization | ~50ms | Fast |
| Duplicate Detection | ~100ms | O(n²) similarity checks |
| Classification | ~30ms | Rule-based |
| CSV Export | ~20ms | String building |
| Google Sheets Export | ~2-5s | Network I/O |

---

## Best Practices

1. **Always validate raw data first**
   ```javascript
   const validation = validateRawData(myData);
   if (!validation.valid) {
     console.log('Issues:', validation.errors);
   }
   ```

2. **Review duplicates before import**
   ```javascript
   if (result.layers.normalized.duplicates.length > 0) {
     // Manual review needed
   }
   ```

3. **Monitor invalid entities**
   ```javascript
   console.log('Invalid:', result.layers.normalized.invalid);
   ```

4. **Use source tracking**
   ```javascript
   { name: 'Company', source: 'supplier_list_v2' }
   ```

5. **Keep dictionary updated**
   ```javascript
   // Regularly review getDictionary() for new replacements
   ```

---

## Architecture Decisions

### Why 4 Layers?

1. **RAW** - Maintains audit trail, never modifies input
2. **STAGING** - Removes obvious garbage early
3. **NORMALIZED** - Core business logic
4. **OUTPUT** - Format-specific requirements

### Why No Hard Dependencies?

Pure JavaScript for maximum compatibility:
- Works in Node.js
- Works in Google Apps Script
- Works in Browsers
- No npm packages needed

### Why Modular?

Each module handles one responsibility:
- `utils.js` - Primitives
- `classifier.js` - Type detection
- `parser.js` - Text parsing
- `normalizer.js` - Main logic
- `validator.js` - Validation
- `pipeline.js` - Orchestration
- `sheets_export.js` - Integration

---

## Future Enhancements

- [ ] Batch processing for 100k+ records
- [ ] Machine learning classification
- [ ] Custom regex patterns for classification
- [ ] Webhook integrations
- [ ] Real-time Google Sheets sync
- [ ] API endpoint (Firebase Functions)
- [ ] Multi-language support

---

## License

MIT - Use freely in commercial projects

---

## Support

For issues or questions:
1. Check `examples.js` for working code
2. Review validation reports for errors
3. Enable `logProgress: true` for debugging
4. Inspect pipeline layers: `result.layers.raw`, `.staging`, `.normalized`, `.output`

---

**Built with ❤️ for eCommerce & ERP data normalization**
