# Node.js App (UI) + Google Sheets (DB)

## Requisitos

- Node 18+
- Un Google Sheet que ya tiene las hojas: `products`, `dictionaries`, `dictionary_pending`
- Service Account con **Google Sheets API** habilitada y el Sheet compartido con su `client_email`

## Setup rápido

1) Instala dependencias:

```bash
cd app
npm install
```

2) Crea credenciales:

- Descarga el JSON de tu Service Account y guárdalo como: `app/config/credentials.json`
- El repo lo ignora por `.gitignore`

3) Define variables de entorno:

En PowerShell:

```powershell
$env:SPREADSHEET_ID="TU_SPREADSHEET_ID"
# opcional si no usas app/config/credentials.json:
# $env:GOOGLE_APPLICATION_CREDENTIALS="C:\ruta\a\credentials.json"
```

En **CMD** (símbolo del sistema clásico):

```bat
cd app
set SPREADSHEET_ID=TU_SPREADSHEET_ID
set GOOGLE_APPLICATION_CREDENTIALS=C:\ruta\completa\a\tu-service-account.json
npm run dev
```

4) Corre el server:

```bash
npm run dev
```

Abre `http://localhost:3000`.

## Endpoints

- `GET /api/products`: devuelve `{ headers, rows }`
- `POST /api/update`: `{ row, col, value }` → actualiza celda
- `POST /api/validate`: recalcula `status` y llena `dictionary_pending` con faltantes

