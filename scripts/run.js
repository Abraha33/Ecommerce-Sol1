import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { runPipeline } from "../etl/pipeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

const raw = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data/raw/products.json"), "utf-8")
);

const result = runPipeline(raw);

const outDir = path.join(ROOT, "data/normalized");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "products_clean.json"),
  JSON.stringify(result, null, 2)
);

console.log("✅ Pipeline completo ejecutado");
