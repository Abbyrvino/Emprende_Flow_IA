/**
 * pdf.service.js
 * Genera un catálogo PDF en grilla de 2 columnas con PDFKit.
 * Sube el resultado a Cloudinary (resource_type: 'raw').
 * Retorna la URL segura del PDF en Cloudinary.
 *
 * REGLA: Sin Puppeteer ni headless browser.
 */

const PDFDocument = require('pdfkit');
const https = require('https');
const http = require('http');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

/**
 * Transforma una URL de Cloudinary para pedir imagen reducida.
 * Inserta w_200,h_200,c_fill,q_70 en la URL para bajar el peso.
 * Si no es URL de Cloudinary, la devuelve intacta.
 */
const optimizarUrlCloudinary = (url) => {
  if (!url) return url;
  // Cloudinary URLs tienen el patrón: .../upload/vXXX/...
  return url.replace(/\/upload\//, '/upload/w_200,h_200,c_fill,q_70,f_jpg/');
};

/**
 * Descarga una imagen desde una URL siguiendo redirects.
 * Retorna un Buffer o null si falla.
 */
const descargarImagen = (url, intentos = 5) => {
  return new Promise((resolve) => {
    const hacer = (currentUrl, restantes) => {
      const cliente = currentUrl.startsWith('https') ? https : http;
      cliente
        .get(currentUrl, (res) => {
          // Seguir redirects (301, 302, 307, 308)
          if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
            if (restantes <= 0) return resolve(null);
            return hacer(res.headers.location, restantes - 1);
          }
          if (res.statusCode !== 200) return resolve(null);
          const chunks = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => resolve(Buffer.concat(chunks)));
          res.on('error', () => resolve(null));
        })
        .on('error', () => resolve(null));
    };
    hacer(url, intentos);
  });
};

/**
 * Sube un Buffer PDF a Cloudinary
 */
const subirPDF = (buffer, nombre) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'emprendeflow/catalogos',
        resource_type: 'raw',
        public_id: `catalogo_${nombre}_${Date.now()}`,
        format: 'pdf',
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

/**
 * @param {Array} productos - Array de instancias Sequelize Producto
 * @param {string} nombreNegocio - Nombre del negocio para el encabezado
 * @returns {Promise<string>} URL del PDF en Cloudinary
 */
const generarCatalogoPDFBuffer = async (productos, nombreNegocio) => {
  const doc = new PDFDocument({ size: 'A4', margin: 40, autoFirstPage: true });

  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));

  // ── Constantes de layout ─────────────────────────────────────────────────────
  const MARGIN       = 40;
  const PAGE_W       = doc.page.width;
  const PAGE_H       = doc.page.height;
  const CONTENT_W    = PAGE_W - MARGIN * 2;
  const COLS         = 2;
  const COL_W        = CONTENT_W / COLS;
  const GUTTER       = 12;           // espacio entre celdas
  const IMG_SIZE     = 130;
  const TEXT_AREA_H  = 60;           // altura reservada para nombre + precio
  const CELL_H       = IMG_SIZE + TEXT_AREA_H + GUTTER;
  const HEADER_H     = 80;           // espacio que ocupa el encabezado inicial

  // ── Encabezado ───────────────────────────────────────────────────────────────
  doc
    .rect(0, 0, PAGE_W, 55)
    .fill('#1e3a5f');

  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(20)
    .text(`Catálogo — ${nombreNegocio}`, MARGIN, 15, { width: CONTENT_W, align: 'center' });

  doc
    .fillColor('#a8c4e0')
    .font('Helvetica')
    .fontSize(9)
    .text(
      `Generado el ${new Date().toLocaleDateString('es-BO')} · EMPRENDE-FLOW IA`,
      MARGIN,
      38,
      { width: CONTENT_W, align: 'center' }
    );

  // ── Grilla de productos con posicionamiento absoluto ─────────────────────────
  // Descargar todas las imágenes en paralelo, optimizadas a 200×200px
  const buffers = await Promise.all(
    productos.map((p) => {
      if (!p.imagen_url) return Promise.resolve(null);
      const urlOptimizada = optimizarUrlCloudinary(p.imagen_url);
      return descargarImagen(urlOptimizada);
    })
  );

  let pageIndex  = 0;      // página actual (0-based)
  const TOP_FIRST = HEADER_H;  // Y inicial en primera página (debajo del header)
  const TOP_REST  = MARGIN;    // Y inicial en páginas subsiguientes

  for (let i = 0; i < productos.length; i++) {
    const col = i % COLS;
    const rowInPage = Math.floor(i / COLS);

    // ¿Necesitamos nueva página?
    const topY = pageIndex === 0 ? TOP_FIRST : TOP_REST;
    const cellY = topY + rowInPage * CELL_H;

    if (cellY + CELL_H > PAGE_H - MARGIN) {
      doc.addPage();
      pageIndex++;
      // Reiniciar el contador de filas para la nueva página
      // Reindexar: calcular cuántos productos caben por página
      const rowsPerPage_first = Math.floor((PAGE_H - MARGIN - TOP_FIRST) / CELL_H);
      const rowsPerPage_rest  = Math.floor((PAGE_H - MARGIN * 2) / CELL_H);

      // Recalcular posición real para esta página
      const productosPaginaAnterior = pageIndex === 1
        ? rowsPerPage_first * COLS
        : rowsPerPage_first * COLS + (pageIndex - 1) * rowsPerPage_rest * COLS;

      // Posición en la página actual
      const idxEnPagina    = i - productosPaginaAnterior; // Fallback: simplificamos abajo
      void idxEnPagina;
    }

    // Cálculo simplificado y robusto: trazar cuántos productos entraron ANTES en página 0
    const rowsPerPage0 = Math.floor((PAGE_H - MARGIN - TOP_FIRST) / CELL_H);
    const rowsPerPageN = Math.floor((PAGE_H - MARGIN * 2) / CELL_H);
    const itemsPage0   = rowsPerPage0 * COLS;

    let localRow, localPage;
    if (i < itemsPage0) {
      localPage = 0;
      localRow  = Math.floor(i / COLS);
    } else {
      const iAfter = i - itemsPage0;
      localPage = 1 + Math.floor(iAfter / (rowsPerPageN * COLS));
      localRow  = Math.floor((iAfter % (rowsPerPageN * COLS)) / COLS);
    }

    // Ir a la página correcta
    const targetPageIdx = localPage;
    while (doc.bufferedPageRange().count - 1 < targetPageIdx) {
      doc.addPage();
    }
    doc.switchToPage(doc.bufferedPageRange().start + targetPageIdx);

    const topOfPage = targetPageIdx === 0 ? TOP_FIRST : TOP_REST;
    const cellX = MARGIN + col * COL_W + (col === 1 ? GUTTER / 2 : 0);
    const effectiveCellW = COL_W - GUTTER / 2;
    const cellYFinal = topOfPage + localRow * CELL_H;

    // Fondo de celda
    doc
      .roundedRect(cellX, cellYFinal, effectiveCellW, CELL_H - GUTTER, 6)
      .fillAndStroke('#f8fafc', '#e2e8f0');

    // Imagen
    const imgBuf = buffers[i];
    const imgX   = cellX + (effectiveCellW - IMG_SIZE) / 2;
    const imgY   = cellYFinal + 8;

    if (imgBuf) {
      try {
        doc.image(imgBuf, imgX, imgY, { width: IMG_SIZE, height: IMG_SIZE, cover: [IMG_SIZE, IMG_SIZE] });
      } catch {
        doc.roundedRect(imgX, imgY, IMG_SIZE, IMG_SIZE, 4).fill('#e2e8f0');
        doc.fillColor('#94a3b8').fontSize(8).text('Sin imagen', imgX, imgY + IMG_SIZE / 2 - 4, { width: IMG_SIZE, align: 'center' });
      }
    } else {
      doc.roundedRect(imgX, imgY, IMG_SIZE, IMG_SIZE, 4).fill('#e2e8f0');
      doc.fillColor('#94a3b8').fontSize(8).text('Sin imagen', imgX, imgY + IMG_SIZE / 2 - 4, { width: IMG_SIZE, align: 'center' });
    }

    // Nombre
    const textX   = cellX + 8;
    const textW   = effectiveCellW - 16;
    const nameY   = imgY + IMG_SIZE + 6;

    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(productos[i].nombre, textX, nameY, { width: textW, align: 'center', lineBreak: false, ellipsis: true });

    // Precio
    doc
      .fillColor('#2563eb')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(
        `Bs. ${parseFloat(productos[i].precio).toFixed(2)}`,
        textX,
        nameY + 14,
        { width: textW, align: 'center' }
      );
  }

  // Pie de página en cada página
  const totalPages = doc.bufferedPageRange().count;
  for (let p = 0; p < totalPages; p++) {
    doc.switchToPage(doc.bufferedPageRange().start + p);
    doc
      .fillColor('#94a3b8')
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Página ${p + 1} de ${totalPages}  ·  EMPRENDE-FLOW IA`,
        MARGIN,
        PAGE_H - 25,
        { width: CONTENT_W, align: 'center' }
      );
  }

  // Finalizar
  await new Promise((resolve) => {
    doc.on('end', resolve);
    doc.end();
  });

  const pdfBuffer = Buffer.concat(chunks);
  return pdfBuffer;
};

const generarCatalogoPDF = async (productos, nombreNegocio) => {
  const pdfBuffer = await generarCatalogoPDFBuffer(productos, nombreNegocio);
  const url = await subirPDF(pdfBuffer, nombreNegocio.replace(/\s+/g, '_'));
  return url;
};

module.exports = { generarCatalogoPDF, generarCatalogoPDFBuffer };
