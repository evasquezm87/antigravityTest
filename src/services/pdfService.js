import { PDFParse } from 'pdf-parse';

const PDF_MAGIC_HEADER = Buffer.from('%PDF-');

/**
 * Verifica que el buffer comience con la cabecera estándar de un archivo PDF (%PDF-).
 * @param {Buffer | Uint8Array} buffer
 * @returns {boolean}
 */
export function hasPdfSignature(buffer) {
  if (!buffer || buffer.length < PDF_MAGIC_HEADER.length) {
    return false;
  }
  const head = Buffer.isBuffer(buffer)
    ? buffer.subarray(0, PDF_MAGIC_HEADER.length)
    : Buffer.from(buffer.subarray(0, PDF_MAGIC_HEADER.length));
  return head.equals(PDF_MAGIC_HEADER);
}

/**
 * Extrae el texto completo, el texto por página y metadatos básicos de un buffer PDF.
 * @param {Buffer | Uint8Array} buffer
 * @returns {Promise<{
 *   totalPages: number,
 *   text: string,
 *   pages: Array<{ page: number, text: string }>,
 *   metadata: {
 *     title: string | null,
 *     author: string | null,
 *     subject: string | null,
 *     creator: string | null,
 *     producer: string | null,
 *     pdfVersion: string | null
 *   }
 * }>}
 */
export async function extractTextFromPdf(buffer) {
  if (!hasPdfSignature(buffer)) {
    const error = new Error('El archivo no tiene una firma PDF válida.');
    error.statusCode = 400;
    throw error;
  }

  const data = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const parser = new PDFParse({ data });

  try {
    const [textResult, infoResult] = await Promise.all([
      parser.getText(),
      parser.getInfo(),
    ]);

    const pages = (textResult.pages ?? []).map((page) => ({
      page: page.num,
      text: (page.text ?? '').trim(),
    }));

    const combinedText = pages
      .map((p) => p.text)
      .filter(Boolean)
      .join('\n\n');

    const info = infoResult?.info ?? {};

    return {
      totalPages: textResult.total ?? pages.length,
      text: combinedText,
      pages,
      metadata: {
        title: info.Title ?? null,
        author: info.Author ?? null,
        subject: info.Subject ?? null,
        creator: info.Creator ?? null,
        producer: info.Producer ?? null,
        pdfVersion: info.PDFFormatVersion ?? null,
      },
    };
  } catch (err) {
    if (err.statusCode) {
      throw err;
    }
    const error = new Error(`No se pudo procesar el archivo PDF: ${err.message}`);
    error.statusCode = 422;
    throw error;
  } finally {
    await parser.destroy();
  }
}
