# PDF Text Extractor API

API sencilla en **Node.js + Express** para recibir un archivo PDF por HTTP y extraer su texto completo, el texto por página y sus metadatos básicos.

## Características

- **Sin escritura en disco:** los archivos se procesan únicamente en memoria (`multer.memoryStorage()`).
- **Validaciones de seguridad básicas:** límite de tamaño (10 MB por defecto), validación de tipo/extensión y verificación de firma mágica `%PDF-`.
- **Respuesta estructurada:** texto combinado, arreglo de páginas y metadatos (`title`, `author`, `pdfVersion`, etc.).
- **Pruebas automatizadas:** suite de integración usando `node:test` nativo de Node.js.

## Estructura del proyecto

```text
├── src/
│   ├── app.js                  # Configuración de Express y manejo de errores
│   ├── server.js               # Punto de entrada HTTP
│   ├── routes/
│   │   └── pdfRoutes.js        # Endpoint POST /api/pdf/extract
│   └── services/
│       └── pdfService.js       # Validación y extracción de texto con pdf-parse
├── tests/
│   └── api.test.js             # Pruebas de integración
└── package.json
```

## Requisitos

- Node.js 20 o superior

## Instalación y ejecución

```bash
npm install
npm start
```

El servidor quedará escuchando en `http://localhost:3000` (puedes cambiar el puerto con la variable de entorno `PORT`).

## Endpoints

### `GET /health`

Comprueba que el servicio esté activo.

```bash
curl http://localhost:3000/health
```

### `POST /api/pdf/extract`

Recibe un archivo PDF en `multipart/form-data` bajo el campo `file`.

```bash
curl -X POST http://localhost:3000/api/pdf/extract \
  -F "file=@/ruta/a/tu/documento.pdf"
```

Ejemplo de respuesta (`200 OK`):

```json
{
  "fileName": "documento.pdf",
  "sizeBytes": 1420,
  "totalPages": 2,
  "text": "Texto página 1\n\nTexto página 2",
  "pages": [
    { "page": 1, "text": "Texto página 1" },
    { "page": 2, "text": "Texto página 2" }
  ],
  "metadata": {
    "title": "Mi Documento",
    "author": "Autor",
    "subject": null,
    "creator": "pdf-lib",
    "producer": "pdf-lib",
    "pdfVersion": "1.7"
  }
}
```

## Pruebas

```bash
npm test
```
