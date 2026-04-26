import pandas as pd
import json
import re
import difflib

INPUT_FILE = "suppliers.xlsx"
OUTPUT_FILE = "suppliers_clean.json"


# ==============================
# NORMALIZACIÓN
# ==============================

def normalize(text):
    text = str(text).upper().strip()
    text = re.sub(r'\.', '', text)  # quitar puntos
    text = re.sub(r'\s+', ' ', text)
    return text


def clean_business_suffix(text):
    # elimina sufijos legales
    text = re.sub(r'\b(SAS|SA|LTDA|S A S|S A)\b', '', text)
    return text.strip()


def generate_id(text):
    return text.replace(" ", "_")


def pretty_name(text):
    return text.title()


# ==============================
# SIMILITUD
# ==============================

def similar(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio()


# ==============================
# PROCESAMIENTO PRINCIPAL
# ==============================

def process_suppliers(df):

    raw_names = df.iloc[:, 0].dropna().tolist()

    clusters = []
    used = set()

    for name in raw_names:

        norm = normalize(name)
        base = clean_business_suffix(norm)

        if base in used:
            continue

        group = [norm]
        used.add(base)

        for other in raw_names:
            other_norm = normalize(other)
            other_base = clean_business_suffix(other_norm)

            if other_base in used:
                continue

            if similar(base, other_base) > 0.9:
                group.append(other_norm)
                used.add(other_base)

        clusters.append(group)

    # construir estructura final
    suppliers = []

    for group in clusters:

        canonical = clean_business_suffix(group[0])

        supplier = {
            "id": generate_id(canonical),
            "name": pretty_name(canonical),
            "aliases": list(set(group)),
            "status": "active"
        }

        suppliers.append(supplier)

    return suppliers


# ==============================
# MAIN
# ==============================

def main():

    df = pd.read_excel(INPUT_FILE)

    suppliers = process_suppliers(df)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump({"suppliers": suppliers}, f, indent=2, ensure_ascii=False)

    print("✅ Suppliers procesados")
    print(f"Total suppliers únicos: {len(suppliers)}")


if __name__ == "__main__":
    main()