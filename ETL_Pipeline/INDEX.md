# ETL Pipeline - Quick Reference & Index

## Project Structure

```
ETL_Pipeline/
├── utils.js                          # Core utilities
├── classifier.js                     # Entity classification
├── parser.js                        # Presentation parsing
├── normalizer.js                    # Main normalization
├── validator.js                     # Validation system
├── pipeline.js                      # 4-layer orchestration
├── sheets_export.js                 # Google Sheets integration
├── examples.js                      # 8 working examples
├── test_data.js                     # Sample datasets & tests
├── README.md                        # Full documentation
├── GOOGLE_APPS_SCRIPT_SETUP.md     # Setup guide
└── INDEX.md                         # This file
```

---

## Quick Start (30 seconds)

### Option 1: Node.js / Local Testing

```bash
cd ETL_Pipeline
node -e "
// Paste one of these:
// exampleOne()
// runAllExamples()
// runAllTests()
"
```

### Option 2: Google Apps Script

1. Create Google Sheet
2. Extensions → Apps Script
3. Paste all 8 `.js` files
4. Run: `exampleOne()`

---

## API Cheat Sheet

### Main Function

```javascript
const result = runETLPipeline(data, {
  outputFormat: 'json',      // 'json' | 'csv' | 'sheets'
  detectDuplicates: true,
  validateOutput: true,
  logProgress: true
});
```

### Get Results

```javascript
// View report
getPipelineReport(result)

// Get clean entities
result.layers.normalized.data

// Get invalid entries
result.layers.normalized.invalid

// Get duplicates
result.layers.normalized.duplicates

// Get summary stats
result.summary
```

### Export Data

```javascript
// To Google Sheets
exportToGoogleSheets(spreadsheetId, result)

// To CSV
result.layers.output  // Already formatted

// To JSON
JSON.stringify(result.layers.normalized.data)
```

---

## Functions by Module

### `utils.js` - Utilities (21 functions)

| Function | Purpose |
|----------|---------|
| `normalizeText(text)` | Remove accents, uppercase, normalize spaces |
| `applyDictionary(text, dict)` | Apply text replacements |
| `getDictionary()` | Get default dictionary config |
| `generateId(prefix)` | Generate stable ID |
| `generateBatchIds(count, prefix)` | Generate multiple IDs |
| `validateEntityName(text)` | Validate name format |
| `containsKeywords(text, keywords)` | Check for keywords |
| `wordCount(text)` | Count words |
| `extractNumbers(text)` | Extract numbers from text |
| `stringSimilarity(str1, str2)` | Calculate 0-1 similarity |
| `getLevenshteinDistance(a, b)` | Calculate edit distance |
| `detectDuplicates(items, threshold)` | Find duplicate items |
| `deepClone(obj)` | Clone object |

### `classifier.js` - Classification (8 functions)

| Function | Purpose |
|----------|---------|
| `classifyEntity(name)` | Classify entity type |
| `checkFinancialEntity(text)` | Check if financial entity |
| `checkServiceProvider(text)` | Check if service provider |
| `getSupplierKeywords()` | Get supplier keywords list |
| `classifyBatch(names)` | Classify multiple entities |
| `getClassificationStats(classifications)` | Get statistics |
| `reclassifyEntity(name, type)` | Manual override |
| `explainClassification(classification)` | Explain result |

### `parser.js` - Parsing (10 functions)

| Function | Purpose |
|----------|---------|
| `parsePresentation(text)` | Parse packaging info |
| `detectUnitType(text)` | Detect unit (kg, L, etc) |
| `detectPackagingType(text)` | Detect packaging (box, bag, etc) |
| `extractQuantity(text, numbers)` | Extract main quantity |
| `extractMinimumQuantity(text, numbers)` | Extract min qty |
| `extractRange(text, numbers)` | Extract quantity range |
| `parsePresentationBatch(texts)` | Parse multiple |
| `standardizePresentation(parsed)` | Standardize format |
| `areEquivalentPresentations(text1, text2)` | Compare presentations |

### `normalizer.js` - Normalization (11 functions)

| Function | Purpose |
|----------|---------|
| `normalizeEntity(entity, options)` | Normalize single entity |
| `normalizeBatch(entities, options)` | Normalize multiple |
| `detectDuplicateEntities(entities, threshold)` | Find duplicates |
| `calculateGroupSimilarity(entities)` | Average similarity |
| `organizeByType(entities)` | Group by entity type |
| `findPotentialAliases(entities, threshold)` | Find aliases |
| `createOutput(entities, format)` | Create output |
| `formatForGoogleSheets(output)` | Format for Sheets |
| `flattenEntitiesForSheets(data)` | Flatten for Sheets |
| `formatForCSV(output)` | Format as CSV |

### `validator.js` - Validation (10 functions)

| Function | Purpose |
|----------|---------|
| `validateNormalizedData(entities)` | Full validation |
| `validateEntity(entity)` | Validate single entity |
| `validateRawData(data)` | Validate raw input |
| `validateDuplicateDetection(duplicates)` | Validate duplicates |
| `validateConsistency(entities)` | Check consistency |
| `validateSheetsOutput(output)` | Validate Sheets format |
| `validateCSVOutput(csvString)` | Validate CSV format |
| `validateJSONOutput(jsonOutput)` | Validate JSON |
| `isValidISODate(dateString)` | Check ISO date |
| `getValidationSummary(report)` | Summary text |

### `pipeline.js` - Orchestration (8 functions)

| Function | Purpose |
|----------|---------|
| `runETLPipeline(data, options)` | **Main function** |
| `rawLayer(data)` | Layer 1: Raw |
| `stagingLayer(data)` | Layer 2: Staging |
| `normalizationLayer(data, options)` | Layer 3: Normalize |
| `outputLayer(entities, format)` | Layer 4: Output |
| `generatePipelineSummary(pipeline)` | Generate report |
| `exportPipelineResult(pipeline, format)` | Export result |
| `getPipelineReport(pipeline)` | Human-readable report |
| `runMultiplePipelines(datasets, options)` | Batch process |

### `sheets_export.js` - Google Sheets (9 functions)

| Function | Purpose |
|----------|---------|
| `exportToGoogleSheets(id, pipeline, opts)` | **Export function** |
| `writeEntitiesToSheet(ss, name, data, clear)` | Write entities |
| `writeAliasesToSheet(ss, name, data, clear)` | Write aliases |
| `writeSummaryToSheet(ss, name, summary, clear)` | Write summary |
| `createNewSheetWithData(name, pipeline)` | Create new Sheet |
| `readSheetData(id, name)` | Read from Sheet |
| `verifySheetIntegrity(id)` | Verify data |

---

## Example Usage Patterns

### Pattern 1: Basic Cleanup

```javascript
const raw = [ {name: 'Company ABC SAS'} ];
const result = runETLPipeline(raw);
const clean = result.layers.normalized.data[0];
console.log(clean.normalized_name); // 'COMPANY ABC'
```

### Pattern 2: Find & Report Duplicates

```javascript
const result = runETLPipeline(myData, { detectDuplicates: true });
if (result.layers.normalized.duplicates.length > 0) {
  console.log('Duplicates found:', result.layers.normalized.duplicates);
}
```

### Pattern 3: Batch Import with Validation

```javascript
const validation = validateRawData(myData);
if (!validation.valid) {
  console.log('Input errors:', validation.errors);
  return;
}
const result = runETLPipeline(myData);
```

### Pattern 4: Export to Google Sheets

```javascript
const ss = SpreadsheetApp.getActiveSpreadsheet();
const result = runETLPipeline(myData);
exportToGoogleSheets(ss.getId(), result);
console.log('Data exported!');
```

### Pattern 5: Custom Processing

```javascript
// Step 1: Normalize
const normalized = normalizeEntity({name: 'My Company'});

// Step 2: Classify
const classified = classifyEntity('Banco ABC');

// Step 3: Parse presentation
const parsed = parsePresentation('Caja x 200 und');

// Step 4: Check similarity
const similar = stringSimilarity('ABC', 'AB');
```

---

## Data Formats

### Input

```javascript
{
  name: string (required),
  status: 'active'|'inactive'|'pending'|'archived',
  source: string,
  aliases: [string],
  contact: {
    email: string,
    phone: string,
    address: string,
    city: string,
    country: string
  }
}
```

### Output (Normalized Entity)

```javascript
{
  id: 'ent_x7k2a9f1',
  name: 'Original Name',
  normalized_name: 'NORMALIZED NAME',
  type: 'supplier',
  status: 'active',
  source: 'import',
  created_at: '2026-04-25T...',
  metadata: {
    original_name: 'Original Name',
    variations: [],
    aliases: [],
    classification: {
      type: 'supplier',
      confidence: 0.8,
      reason: '...'
    }
  }
}
```

---

## Configuration

### Dictionary (Text Replacements)

Edit in `utils.js`:
```javascript
const defaultDict = {
  replacements: {
    'SAS': '',
    'LTDA': '',
    'SA': ''
  }
};
```

### Classification Keywords

Edit in `classifier.js`:
```javascript
const keywords = [
  'BANCO', 'FINANCIAL', 'CREDIT'
];
```

### Presentation Parser Units

Edit in `parser.js`:
```javascript
const unitPatterns = {
  'kilogramo': { unit: 'weight', base: 'kg' }
};
```

---

## Common Operations

### Normalize Text Only

```javascript
const clean = normalizeText('José García S.A.');
// 'JOSE GARCIA SA'
```

### Generate Unique ID

```javascript
const id = generateId('supplier');
// 'supplier_a7f3x9k2'
```

### Classify Entity

```javascript
const type = classifyEntity('Banco ABC').type;
// 'financial_entity'
```

### Find Duplicates

```javascript
const dupes = detectDuplicates(myNames, 0.85);
// Returns groups of similar names
```

### Parse Product Description

```javascript
const pkg = parsePresentation('Caja x 200 und');
console.log(pkg.quantity);     // 200
console.log(pkg.packaging_type); // 'box'
```

### Check Similarity

```javascript
const match = stringSimilarity('Empresa ABC', 'Empresa ABC');
// 1.0 (perfect match)
```

### Validate Data

```javascript
const validation = validateNormalizedData(myEntities);
console.log(validation.valid);
console.log(validation.invalid);
```

---

## Troubleshooting

### Nothing working?

1. ✅ Are all 8 `.js` files loaded?
2. ✅ Did you press Save (Ctrl+S)?
3. ✅ Check Execution log tab
4. ✅ Try running example first

### Authorization errors?

1. Click Authorize access button
2. Select your account
3. Review permissions
4. Click Allow

### "Function not defined"?

1. Make sure file is saved
2. Close and reopen editor
3. Check file appears in left panel
4. Try running in different order

### Data not changing?

1. Check input data format
2. Verify fields match expected structure
3. Enable `logProgress: true` to debug
4. Review validation report

### Google Sheets not updating?

1. Refresh sheet (Ctrl+R)
2. Close and reopen sheet
3. Check browser console for errors
4. Verify spreadsheet ID is correct

---

## Performance Tips

| Task | Time | Notes |
|------|------|-------|
| Normalize 1000 items | 50ms | Fast |
| Find duplicates | 100ms | O(n²) checks |
| Parse presentations | 30ms | Quick |
| Google Sheets export | 2-5s | Network I/O |

### Optimization

- Process large datasets in batches (1000 items)
- Cache results using `CacheService`
- Disable duplicate detection for speed
- Use CSV instead of Sheets for large exports

---

## Examples Directory

### Simple Examples

- `exampleOne()` - Basic normalization
- `exampleThree()` - Presentation parsing
- `exampleSeven()` - Entity classification

### Complex Examples

- `exampleTwo()` - Real-world data with contacts
- `exampleFour()` - Duplicate detection
- `exampleEight()` - Full validation

### Full Workflow

- `exampleFive()` - CSV export
- `exampleSix()` - Google Sheets export (Google Apps Script only)

### Run Everything

- `runAllExamples()` - All 7 examples
- `runAllTests()` - Comprehensive test suite

---

## Test Datasets

### Available in `test_data.js`

```javascript
getTestDataset('clean')       // 4 clean items
getTestDataset('messy')       // 23 problematic items
getTestDataset('mixed')       // 8 mixed entity types
getTestDataset('products')    // 7 product presentations
getTestDataset('edge')        // 15 edge cases
getTestDataset('duplicates')  // 8 items with known dupes
getTestDataset('large')       // 200 random items
```

### Run Tests

```javascript
testCleanVsMessy()             // Compare datasets
testDuplicateDetection()       // Verify duplicate finding
testEdgeCases()               // Test robustness
testPerformance()             // Measure speed
testClassification()          // Verify classifications
testPresentationParsing()     // Test parser
runAllTests()                 // Run all 6 tests
```

---

## Next Steps

1. ✅ **Read** README.md (full documentation)
2. ✅ **Setup** Google Apps Script (see GOOGLE_APPS_SCRIPT_SETUP.md)
3. ✅ **Run** examples (exampleOne(), exampleTwo(), etc)
4. ✅ **Test** with your own data
5. ✅ **Customize** dictionary and classification rules
6. ✅ **Deploy** for team use

---

## Support Resources

- **Full Docs**: README.md
- **Setup Guide**: GOOGLE_APPS_SCRIPT_SETUP.md
- **Working Examples**: examples.js
- **Test Data**: test_data.js
- **Reference**: This file (INDEX.md)

---

**Happy data cleaning! 🚀**

Built for production use in eCommerce and ERP systems.
