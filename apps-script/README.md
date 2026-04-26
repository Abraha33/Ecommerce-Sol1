# Google Apps Script + Sheets (ETL)

Este directorio es el **proyecto Apps Script** que prepara el libro e importa `products_clean.json`.

## Opción A — Pegar en un Sheet ya existente (rápido)

1. Abre [Google Sheets](https://sheets.google.com) y crea un libro.
2. **Extensiones → Apps Script**.
3. Borra el contenido de `Code.gs` y pega el contenido de `Code.gs` de este repo.
4. Guarda. Vuelve al libro, **recarga la página**: aparece el menú **ETL Catálogo**.
5. **1. Preparar libro** → crea `products` y `_config`.
6. Sube `data/normalized/products_clean.json` a Drive → clic derecho → **Obtener enlace** → acceso “Cualquiera con el enlace”.
7. URL de descarga directa típica:
   `https://drive.google.com/uc?export=download&id=TU_FILE_ID`
8. Pega esa URL en **`_config`!B1**.
9. **ETL Catálogo → 2. Importar desde URL**.

La primera vez Google pedirá autorizar `UrlFetchApp` y acceso al documento.

## Opción B — clasp (CLI)

### Conectarte a tu Apps Script existente (tu link)

Tu proyecto ya existe en Apps Script, así que NO uses `clasp create`. Solo conéctate y haz `pull/push`.

1) Instala y loguéate:

```bash
npm i -g @google/clasp
clasp login
```

2) En este repo:

```bash
cd apps-script
```

3) Ya dejé creado `apps-script/.clasp.json` con tu `scriptId`. Ahora:

```bash
clasp pull
```

Eso descarga lo que está en la nube al folder `apps-script/`. Luego puedes:

```bash
clasp push
clasp open
```

Si `clasp pull` te pide habilitar la API, sigue el link que te muestra y habilita “Google Apps Script API”.

### Crear un proyecto nuevo (solo si no existiera)

```bash
npm i -g @google/clasp
clasp login
cd apps-script
clasp create --type sheets --title "ETL Catálogo" --rootDir .
```

Eso crea un Sheet vinculado y un `.clasp.json` en esta carpeta. Si clasp generó un `Code.gs` vacío, sustitúyelo por el de este repo y ejecuta:

```bash
clasp push
clasp open
```

Abre el enlace que muestra `clasp open`.

## Script “sueltos” (sin Sheet)

Si ejecutas `createDemoCatalogWorkbook()` desde el editor de un proyecto **independiente**, se crea un libro nuevo y verás la URL en **Ver → Registros (Logger)**.

## Formato del JSON

Debe coincidir con la salida de `npm run etl`:

- `processed`: array de productos (campos `nombre`, `normalized_name`, `entity_type`, `presentation`, etc.).
