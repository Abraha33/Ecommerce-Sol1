import json
import os

def extraer_presentaciones_unicas(ruta_archivo):
    # 1. Verificar si el archivo existe antes de intentar abrirlo
    if not os.path.exists(ruta_archivo):
        print(f"❌ Error: El archivo '{ruta_archivo}' no se encuentra en la carpeta actual.")
        return []

    try:
        with open(ruta_archivo, 'r', encoding='utf-8') as f:
            datos = json.load(f)
        
        presentaciones = set()

        for producto in datos:
            # Usamos .get() para evitar errores si no existe la clave 'variants'
            variantes = producto.get('variants', [])
            for variante in variantes:
                nombre_pres = variante.get('presentation')
                if nombre_pres:
                    # .strip() elimina espacios en blanco accidentales al inicio/final
                    presentaciones.add(nombre_pres.strip())
        
        return sorted(list(presentaciones))

    except json.JSONDecodeError:
        print("❌ Error: El archivo no tiene un formato JSON válido.")
        return []
    except Exception as e:
        print(f"❌ Ocurrió un error inesperado: {e}")
        return []

# --- EJECUCIÓN ---
archivo_json = 'ecoplast_data.json'
lista_unicas = extraer_presentaciones_unicas(archivo_json)

if lista_unicas:
    print(f"✅ Se encontraron {len(lista_unicas)} presentaciones únicas:\n")
    for p in lista_unicas:
        print(f"- {p}")