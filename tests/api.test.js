import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { createApp } from '../src/app.js';

async function createSamplePdf(pagesText, { title = 'Documento de Prueba', author = 'Demo' } = {}) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setAuthor(author);
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const text of pagesText) {
    const page = doc.addPage();
    page.drawText(text, { x: 50, y: 700, size: 16, font });
  }

  return Buffer.from(await doc.save());
}

describe('PDF Text Extractor API', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp({ maxFileSizeBytes: 50 * 1024 }); // 50 KB en tests
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });

  it('GET /health responde 200 con estado ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'pdf-text-extractor-api');
    assert.ok(body.timestamp);
  });

  it('POST /api/pdf/extract extrae texto, páginas y metadatos de un PDF real', async () => {
    const pdfBuffer = await createSamplePdf(
      ['Hola desde la pagina uno', 'Contenido de la segunda pagina'],
      { title: 'Reporte Demo', author: 'Usuario Test' }
    );

    const form = new FormData();
    form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), 'reporte.pdf');

    const res = await fetch(`${baseUrl}/api/pdf/extract`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.fileName, 'reporte.pdf');
    assert.equal(body.totalPages, 2);
    assert.match(body.text, /Hola desde la pagina uno/);
    assert.match(body.text, /Contenido de la segunda pagina/);
    assert.equal(body.pages.length, 2);
    assert.equal(body.pages[0].page, 1);
    assert.match(body.pages[0].text, /Hola desde la pagina uno/);
    assert.equal(body.pages[1].page, 2);
    assert.match(body.pages[1].text, /Contenido de la segunda pagina/);
    assert.equal(body.metadata.title, 'Reporte Demo');
    assert.equal(body.metadata.author, 'Usuario Test');
  });

  it('POST /api/pdf/extract retorna 400 si no se envía archivo', async () => {
    const form = new FormData();
    const res = await fetch(`${baseUrl}/api/pdf/extract`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /adjuntar un archivo PDF/i);
  });

  it('POST /api/pdf/extract retorna 400 si se sube un archivo que no es PDF', async () => {
    const form = new FormData();
    form.append('file', new Blob(['hola texto plano'], { type: 'text/plain' }), 'notas.txt');

    const res = await fetch(`${baseUrl}/api/pdf/extract`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /Solo se permiten archivos PDF/i);
  });

  it('POST /api/pdf/extract rechaza archivos con extensión .pdf pero contenido falso', async () => {
    const form = new FormData();
    form.append('file', new Blob(['esto no es un pdf'], { type: 'application/pdf' }), 'falso.pdf');

    const res = await fetch(`${baseUrl}/api/pdf/extract`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /firma PDF válida/i);
  });

  it('POST /api/pdf/extract retorna 413 cuando el archivo supera el límite', async () => {
    const bigBuffer = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(60 * 1024, 'A')]);
    const form = new FormData();
    form.append('file', new Blob([bigBuffer], { type: 'application/pdf' }), 'grande.pdf');

    const res = await fetch(`${baseUrl}/api/pdf/extract`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 413);
    const body = await res.json();
    assert.match(body.error, /tamaño máximo/i);
  });
});
