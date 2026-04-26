import json
import re
import difflib
from collections import defaultdict

def cargar_tus_categorias_flexible(ruta):
    """Extrae nombres de categorías de tu JSON de strings."""
    nombres = []
    try:
        with open(ruta, 'r', encoding='utf-8') as f:
            contenido = f.read()
            # Captura lo que hay en 'nombre': 'VALOR'
            encontrados = re.findall(r"['\"]nombre['\"]:\s*['\"](.*?)['\"]", contenido)
            nombres = [n.strip() for n in encontrados if n.strip()]
    except Exception as e:
        print(f"❌ Error categorías: {e}")
    return sorted(list(set(nombres)))

def recuperar_productos_ecoplast(ruta):
    """Extrae productos individualmente para saltar errores de formato."""
    productos = []
    try:
        with open(ruta, 'r', encoding='utf-8') as f:
            contenido = f.read()
        
        # Dividir por el inicio de cada objeto SKU
        bloques = re.split(r'(?=\{\s*"sku")', contenido)
        for bloque in bloques:
            if "sku" not in bloque: continue
            try:
                # Limpieza básica de comas y espacios
                limpio = re.sub(r',\s*([\]}])', r'\1', bloque.strip().rstrip(','))
                if not limpio.endswith('}'): limpio += '}'
                productos.append(json.loads(limpio))
            except:
                # Intento final con regex si json.loads falla
                try:
                    match = re.search(r'(\{.*\})', bloque, re.DOTALL)
                    if match: productos.append(json.loads(match.group(1)))
                except: continue
    except Exception as e:
        print(f"❌ Error Ecoplast: {e}")
    return productos

def obtener_mejor_categoria(cat_eco, mis_cats):
    """Lógica mejorada para encontrar tu categoría."""
    # 1. Intento exacto
    if cat_eco in mis_cats: return cat_eco
    
    # 2. Probar con la última parte de la jerarquía (ej: de "Desechables - Madera", usa "Madera")
    partes = [p.strip() for p in cat_eco.split('-')]
    ultima_parte = partes[-1]
    
    match_cercano = difflib.get_close_matches(ultima_parte, mis_cats, n=1, cutoff=0.3)
    if match_cercano:
        return match_cercano[0]
    
    # 3. Probar con la primera parte
    match_primero = difflib.get_close_matches(partes[0], mis_cats, n=1, cutoff=0.3)
    if match_primero:
        return match_primero[0]
        
    return f"REVISAR: {cat_eco}"

def generar_catalogo_agrupado(archivo_eco, archivo_cats, salida):
    print("🚀 Procesando categorías y productos...")
    
    mis_categorias = cargar_tus_categorias_flexible(archivo_cats)
    productos_crudos = recuperar_productos_ecoplast(archivo_eco)
    
    if not productos_crudos:
        print("❌ No se encontraron productos.")
        return

    # Organizar: Categoria -> Lista de Productos
    resultado = defaultdict(list)

    for p in productos_crudos:
        cat_eco = p.get('category', 'Sin Categoria')
        cat_final = obtener_mejor_categoria(cat_eco, mis_categorias)

        # Formato de producto
        item = {
            "sku": p.get("sku"),
            "nombre": p.get("name"),
            "presentaciones": {}
        }

        # Variantes ordenadas
        variantes = p.get('variants', [])
        if variantes:
            ordenadas = sorted(variantes, key=lambda x: x.get('price', 0))
            for i, v in enumerate(ordenadas, start=1):
                nombre_p = v.get('presentation', '').replace('und (es)', 'Unidad(es)').strip()
                item["presentaciones"][str(i)] = {
                    "presentation": nombre_p,
                    "price": v.get("price")
                }

        resultado[cat_final].append(item)

    # Guardar
    with open(salida, 'w', encoding='utf-8') as f:
        json.dump(resultado, f, ensure_ascii=False, indent=4)
    
    print(f"✨ ¡Éxito! Se crearon {len(resultado)} categorías en el archivo '{salida}'.")

# --- CORRER ---
generar_catalogo_agrupado('ecoplast_data.json', 'categorias.json', 'CATALOGO_AGRUPADO.json')