import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

const folders = [
  "data/raw",
  "data/staging",
  "data/normalized",
  "data/output",
  "dictionaries",
  "etl",
  "scripts"
];

/** JSON que viven en /dictionaries (no son catálogo crudo en root). */
const DICTIONARY_FILES = new Map([
  ["categorias.json", "categorias.json"],
  ["material.json", "material.json"],
  ["colors.json", "colors.json"],
  ["brands.json", "brands.json"],
  ["suppliers_clean.json", "suppliers.json"],
  ["suppliers.json", "suppliers.json"],
  ["Attribute_Profiles.json", "Attribute_Profiles.json"],
  ["brands_structured.json", "brands_structured.json"],
  ["marcas_oraculo.json", "marcas_oraculo.json"]
]);

function ensureStructure() {
  folders.forEach((folder) => {
    const fullPath = path.join(ROOT, folder);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      console.log("Created:", folder);
    }
  });
}

/**
 * Mueve un archivo a un directorio destino, o fusiona un directorio fuente en destino.
 */
function moveFile(src, destDir) {
  const absSrc = path.isAbsolute(src) ? src : path.join(ROOT, src);
  if (!fs.existsSync(absSrc)) return;

  const absDestDir = path.isAbsolute(destDir) ? destDir : path.join(ROOT, destDir);
  fs.mkdirSync(absDestDir, { recursive: true });

  const stat = fs.statSync(absSrc);
  const fileName = path.basename(absSrc);

  if (stat.isDirectory()) {
    for (const ent of fs.readdirSync(absSrc)) {
      const from = path.join(absSrc, ent);
      const to = path.join(absDestDir, ent);
      if (fs.existsSync(to)) {
        console.warn("Skip (exists):", path.relative(ROOT, to));
        continue;
      }
      fs.renameSync(from, to);
      console.log(`Moved ${ent} → ${path.relative(ROOT, absDestDir)}`);
    }
    try {
      fs.rmdirSync(absSrc);
    } catch {
      /* no vacío u otro error */
    }
    return;
  }

  const target = path.join(absDestDir, fileName);
  if (fs.existsSync(target)) {
    console.warn("Skip (exists):", path.relative(ROOT, target));
    return;
  }
  fs.renameSync(absSrc, target);
  console.log(`Moved ${fileName} → ${path.relative(ROOT, absDestDir)}`);
}

function reorganize() {
  const entries = fs.readdirSync(ROOT, { withFileTypes: true });

  for (const ent of entries) {
    if (!ent.isFile()) continue;
    const name = ent.name;
    if (!name.endsWith(".json")) continue;
    if (name === "package.json" || name === "package-lock.json") continue;

    const src = path.join(ROOT, name);
    if (DICTIONARY_FILES.has(name)) {
      const destName = DICTIONARY_FILES.get(name);
      const dest = path.join(ROOT, "dictionaries", destName);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (!fs.existsSync(dest)) {
        fs.renameSync(src, dest);
        console.log(`Moved ${name} → dictionaries/${destName}`);
      } else {
        console.warn("Skip dictionary (exists):", destName);
      }
      continue;
    }

    moveFile(src, path.join(ROOT, "data/raw"));
  }

  for (const ent of entries) {
    if (!ent.isFile()) continue;
    if (!ent.name.endsWith(".xlsx")) continue;
    moveFile(path.join(ROOT, ent.name), path.join(ROOT, "data/raw"));
  }

  const etlDict = path.join(ROOT, "ETL_Pipeline", "dictionaries");
  if (fs.existsSync(etlDict)) {
    moveFile(etlDict, path.join(ROOT, "dictionaries"));
  }

  console.log("✅ Repo reorganizado");
}

function run() {
  ensureStructure();
  reorganize();
}

run();
