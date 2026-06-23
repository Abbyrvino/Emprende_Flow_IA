const { Catalogo, Producto, Negocio } = require('../models');
const { generarCatalogoPDF, generarCatalogoPDFBuffer } = require('../services/pdf.service');

const nombreArchivoCatalogo = (catalogo) => {
  const base = (catalogo.nombre || `catalogo-${catalogo.id}`)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  return `${base || `catalogo-${catalogo.id}`}.pdf`;
};

/**
 * POST /catalogos/generar
 * Genera PDF con todos los productos activos del negocio,
 * lo sube a Cloudinary y guarda el registro.
 */
const generar = async (req, res, next) => {
  try {
    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const productos = await Producto.findAll({
      where: { id_negocio: req.user.negocio.id, activo: true },
    });

    if (productos.length === 0) {
      return res.status(400).json({ error: 'No tienes productos activos para incluir en el catálogo.' });
    }

    const url_pdf = await generarCatalogoPDF(productos, req.user.negocio.nombre);

    const catalogo = await Catalogo.create({
      id_negocio: req.user.negocio.id,
      nombre: `Catálogo ${new Date().toLocaleDateString('es-BO')}`,
      url_pdf,
    });

    return res.status(201).json({ catalogo });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /catalogos
 * Lista los catálogos generados del negocio del emprendedor
 */
const listar = async (req, res, next) => {
  try {
    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const catalogos = await Catalogo.findAll({
      where: { id_negocio: req.user.negocio.id },
      order: [['createdAt', 'DESC']],
    });

    return res.json({ catalogos });
  } catch (error) {
    next(error);
  }
};

const descargar = async (req, res, next) => {
  try {
    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const catalogo = await Catalogo.findOne({
      where: { id: req.params.id, id_negocio: req.user.negocio.id },
    });

    if (!catalogo) {
      return res.status(404).json({ error: 'Catalogo no encontrado.' });
    }

    const productos = await Producto.findAll({
      where: { id_negocio: req.user.negocio.id, activo: true },
    });

    if (productos.length === 0) {
      return res.status(400).json({ error: 'No tienes productos activos para descargar el catalogo.' });
    }

    const buffer = await generarCatalogoPDFBuffer(productos, req.user.negocio.nombre);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivoCatalogo(catalogo)}"`);
    res.setHeader('Content-Length', buffer.length);

    return res.send(buffer);
  } catch (error) {
    next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const catalogo = await Catalogo.findOne({
      where: { id: req.params.id, id_negocio: req.user.negocio.id },
    });

    if (!catalogo) {
      return res.status(404).json({ error: 'Catalogo no encontrado.' });
    }

    await catalogo.destroy();
    return res.json({ message: 'Catalogo eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { generar, listar, descargar, eliminar };
