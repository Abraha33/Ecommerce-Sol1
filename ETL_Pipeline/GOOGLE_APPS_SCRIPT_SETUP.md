# Google Apps Script Setup Guide

Complete step-by-step instructions to deploy the ETL Pipeline in Google Apps Script.

---

## Prerequisites

- Google Account
- Access to Google Sheets
- Basic familiarity with Google Sheets

---

## Step 1: Create a Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com)
2. Click **"+ Create"** → **"Blank spreadsheet"**
3. Name your sheet: `ETL Pipeline`
4. **Keep the tab open** (we'll use it in Step 2)

---

## Step 2: Open Apps Script Editor

1. In your Google Sheet, click **Extensions** (top menu)
2. Select **Apps Script**
3. A new tab will open with the Apps Script editor
4. You should see a blank `Code.gs` file with:
   ```javascript
   function myFunction() {
   
   }
   ```

---

## Step 3: Add All ETL Pipeline Files

In the Apps Script editor, you'll add 8 files. Follow these steps for each:

### File 1: utils.gs

1. Right-click on **Code.gs** → **Rename** → Type `utils.gs`
2. **Delete** the default `myFunction()` code
3. **Copy** the entire contents of `utils.js` from the project
4. **Paste** it into `utils.gs`
5. Press **Ctrl+S** (or Cmd+S) to save

### Files 2-8: Add Remaining Modules

For each remaining file (classifier, parser, normalizer, validator, pipeline, sheets_export, examples):

1. Click **+ (plus icon)** next to `utils.gs` → **New file**
2. Select **Script** as file type
3. Name it: `classifier.gs` (or appropriate name)
4. Delete the default function
5. Copy entire contents from `.js` file
6. Paste into the `.gs` file
7. Press **Ctrl+S** to save

**Order doesn't matter**, but suggested:
1. utils.gs
2. classifier.gs
3. parser.gs
4. normalizer.gs
5. validator.gs
6. pipeline.gs
7. sheets_export.gs
8. examples.gs

**Result:** You should have 8 files in the left panel.

---

## Step 4: Verify Setup

1. Click on **examples.gs**
2. Look for the `exampleOne` function
3. Click **Run** button (or press **Ctrl+Enter**)
4. When prompted, authorize the app:
   - Click **"Authorize access"**
   - Select your Google Account
   - Review permissions (Apps Script needs to edit Sheets)
   - Click **"Allow"**

You should see logs in the **Execution log** tab at the bottom.

---

## Step 5: Run Your First Example

### Example 1: Simple Normalization

```javascript
// In Apps Script, run this function:
exampleOne()

// Results appear in the Execution log
```

**Expected Output:**
```
STATUS: SUCCESS
Total Input: 8 items
Valid: X items
Processing complete...
```

---

## Step 6: Try the Google Sheets Export

### Quick Test

1. Go back to your Google Sheet tab
2. In the Apps Script editor, scroll down to find the `exampleSix()` function in examples.gs
3. **Before running**, open your Google Sheet in another tab to see results in real-time
4. In Apps Script, run:
   ```javascript
   exampleSix()
   ```
5. Go back to your Sheet tab and **refresh** (Ctrl+R or Cmd+R)
6. You should see new sheets created: **entities**, **aliases**, **summary**

---

## Step 7: Process Your Own Data

### Method A: Manual Input (Small Datasets)

1. Create a new sheet in your spreadsheet called `input`
2. Add columns: `name`, `status`, `source`
3. Enter your data:
   ```
   | name                 | status | source     |
   |----------------------|--------|------------|
   | Company ABC          | active | supplier   |
   | Juan García López    | active | contact    |
   | Banco de Colombia    | active | financial  |
   ```

4. In Apps Script, create a new function:
   ```javascript
   function processMyData() {
     // Get data from sheet
     const ss = SpreadsheetApp.getActiveSpreadsheet();
     const sheet = ss.getSheetByName('input');
     const range = sheet.getDataRange();
     const values = range.getValues();
     
     // Convert to objects
     const headers = values[0];
     const data = values.slice(1).map(row => {
       const obj = {};
       headers.forEach((header, i) => {
         obj[header] = row[i];
       });
       return obj;
     });
     
     // Run pipeline
     const result = runETLPipeline(data, {
       outputFormat: 'json',
       detectDuplicates: true,
       logProgress: true
     });
     
     // Export to sheets
     exportToGoogleSheets(ss.getId(), result);
     
     // Show report
     Logger.log(getPipelineReport(result));
   }
   ```

5. Run this function with **Run** button

### Method B: Load from URL

```javascript
function processDataFromURL() {
  const url = 'https://your-domain.com/data.json';
  const response = UrlFetchApp.fetch(url);
  const data = JSON.parse(response.getContentText());
  
  const result = runETLPipeline(data);
  exportToGoogleSheets(SpreadsheetApp.getActiveSpreadsheet().getId(), result);
}
```

### Method C: Import from CSV

1. Upload CSV to Google Drive
2. Share it publicly (get link)
3. Use this script:
   ```javascript
   function processFromCSV() {
     const csvUrl = 'https://drive.google.com/uc?export=download&id=FILE_ID';
     const response = UrlFetchApp.fetch(csvUrl);
     const csv = response.getContentText();
     
     // Parse CSV
     const lines = csv.split('\n');
     const headers = lines[0].split(',');
     const data = lines.slice(1).map(line => {
       const values = line.split(',');
       const obj = {};
       headers.forEach((h, i) => obj[h] = values[i]);
       return obj;
     });
     
     const result = runETLPipeline(data);
     exportToGoogleSheets(SpreadsheetApp.getActiveSpreadsheet().getId(), result);
   }
   ```

---

## Step 8: Schedule Automatic Processing (Optional)

To run pipeline automatically on a schedule:

1. In Apps Script, click **Triggers** (alarm icon in left menu)
2. Click **"+ Create new trigger"**
3. Choose your function from dropdown (e.g., `processMyData`)
4. Set frequency:
   - **Time interval**: "Hour timer" or "Day timer"
   - Select time window
5. Click **"Save"**

Now your data will process automatically!

---

## Step 9: Monitor Execution

### View Logs

1. In Apps Script editor, click **Executions** (clock icon)
2. See all function runs with timestamps
3. Click on any execution to see details/errors

### Debug Mode

Add debug logs to your functions:

```javascript
function myPipeline() {
  Logger.log('Starting pipeline...');
  
  const result = runETLPipeline(myData);
  
  Logger.log('Layers: ' + JSON.stringify(result.layers, null, 2));
  Logger.log('Errors: ' + result.errors.join(', '));
  
  return result;
}
```

View logs in **Execution log** tab.

---

## Common Issues & Solutions

### Issue: "ReferenceError: normalizeText is not defined"

**Cause:** Files not saved or imported in wrong order

**Solution:**
1. Make sure all 8 `.gs` files are in the project
2. Click **File** → **Project Settings**
3. Verify "Script ID" exists
4. Press **Ctrl+S** to force save all files
5. Try running again

---

### Issue: "Authorization Required"

**Solution:**
1. Click **Authorize access** button
2. Select your Google Account
3. Review permissions → Click **Allow**

---

### Issue: "Cannot find method `SpreadsheetApp`"

**Cause:** Running code in wrong environment

**Solution:** Make sure you're in Google Apps Script, not a regular script editor

---

### Issue: Sheet not appearing in Sheets

**Cause:** Need to refresh page

**Solution:**
1. In your Google Sheet tab, press **Ctrl+R** or **Cmd+R**
2. Or close and reopen the sheet

---

### Issue: "Quota exceeded" error

**Cause:** Too many API calls

**Solution:**
1. Wait 30 seconds
2. Run again
3. For large datasets, process in batches (1000 items at a time)

---

## Performance Tips

### Batch Large Datasets

Don't process all 100k records at once:

```javascript
function processBatch() {
  const allData = fetchAllData();  // 100k records
  const batchSize = 1000;
  
  for (let i = 0; i < allData.length; i += batchSize) {
    const batch = allData.slice(i, i + batchSize);
    const result = runETLPipeline(batch);
    exportToGoogleSheets(ss.getId(), result);
    
    Utilities.sleep(1000);  // Wait between batches
  }
}
```

### Cache Results

```javascript
function cacheResults() {
  const cache = CacheService.getScriptCache();
  
  const cached = cache.get('clean_data');
  if (cached) {
    return JSON.parse(cached);
  }
  
  const result = runETLPipeline(data);
  cache.put('clean_data', JSON.stringify(result), 3600);  // 1 hour
  
  return result;
}
```

---

## Advanced: Custom Deployments

### Deploy as Web App

1. Click **Deploy** (top right)
2. Select **"New deployment"**
3. Choose type: **Web app**
4. Set "Execute as" to your account
5. Set "Who has access" to "Anyone"
6. Click **Deploy**
7. Copy the URL

Now other users can access via:
```
https://script.google.com/macros/d/{DEPLOYMENT_ID}/usurp
```

### Deploy as API

```javascript
function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  const result = runETLPipeline(data);
  
  return ContentService.createTextOutput(
    JSON.stringify(result)
  ).setMimeType(ContentService.MimeType.JSON);
}
```

Call from external service:
```javascript
fetch('YOUR_DEPLOYMENT_URL', {
  method: 'POST',
  payload: JSON.stringify(myData)
})
```

---

## Next Steps

1. ✅ Run examples to understand functionality
2. ✅ Process sample data through pipeline
3. ✅ Review generated entities and duplicates
4. ✅ Customize dictionary and classification rules
5. ✅ Set up automatic scheduling
6. ✅ Deploy for team use

---

## Support & Troubleshooting

**Check these resources:**

1. **README.md** - Full feature documentation
2. **examples.js** - 8 working code examples
3. **Execution log** - Debug output
4. **Triggers page** - Scheduled job status

**Common operations:**

```javascript
// View pipeline report
runETLPipeline(myData);
getPipelineReport(result);

// Export to CSV
const csv = createOutput(entities, 'csv');
Logger.log(csv);

// Find duplicates
detectDuplicateEntities(normalizedEntities, 0.85);

// Verify sheet integrity
verifySheetIntegrity(spreadsheetId);
```

---

**You're all set! Happy data cleaning! 🚀**
