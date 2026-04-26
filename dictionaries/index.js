import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadJSON(fileName) {
  const p = path.join(__dirname, fileName);
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

export const DICTIONARIES = {
  categories: loadJSON("categorias.json"),
  materials: loadJSON("material.json"),
  colors: loadJSON("colors.json"),
  brands: loadJSON("brands.json"),
  suppliers: loadJSON("suppliers.json")
};
