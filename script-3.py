import json
import re

INPUT_FILE = "brands.json"
OUTPUT_FILE = "brands_structured.json"


# ==============================
# REGLAS HEURÍSTICAS
# ==============================

def is_supplier(name):
    return any(x in name for x in [
        "S.A.S", "SAS", "LTDA", "S.A", "S A",
        "COMERCIAL", "DISTRIB", "PROMOCIONES"
    ])


def is_suspicious(name):
    # nombres muy largos o con conectores
    return len(name.split()) > 2 or " Y " in name


def normalize_name(name):
    name = name.strip().upper()

    # quitar puntos tipo S.A.S.
    name = re.sub(r'\.', '', name)

    return name


def pretty_name(name):
    return name.title()


def generate_id(name):
    return normalize_name(name).replace(" ", "_")


# ==============================
# PROCESAMIENTO
# ==============================

def process_brands(raw_list):

    brands = []
    suppliers = []
    review = []

    seen = set()

    for raw in raw_list:

        norm = normalize_name(raw)

        if norm in seen:
            continue

        seen.add(norm)

        brand_obj = {
            "id": generate_id(norm),
            "name": pretty_name(norm),
            "aliases": []
        }

        # Clasificación
        if is_supplier(norm):
            suppliers.append(brand_obj)
        elif is_suspicious(norm):
            review.append(brand_obj)
        else:
            brands.append(brand_obj)

    return {
        "brands": brands,
        "suppliers_candidates": suppliers,
        "review": review
    }


# ==============================
# MAIN
# ==============================

def main():

    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        raw_data = json.load(f)

    result = process_brands(raw_data)

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print("✅ Procesamiento completado")
    print(f"Brands: {len(result['brands'])}")
    print(f"Suppliers candidatos: {len(result['suppliers_candidates'])}")
    print(f"Revisión manual: {len(result['review'])}")


if __name__ == "__main__":
    main()