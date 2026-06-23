const { Op } = require('sequelize');
const { Producto, Negocio, Categoria } = require('../models');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

/**
 * Sube un buffer a Cloudinary y retorna la URL segura
 */
const subirImagen = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'emprendeflow/productos', resource_type: 'image' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

/**
 * GET /productos
 * Lista productos activos con filtros opcionales: ?categoria=, ?negocio=, ?q=
 */
const listar = async (req, res, next) => {
  try {
    const { categoria, negocio, q } = req.query;
    const where = { activo: true };

    if (categoria) where.id_categoria = categoria;
    if (negocio) where.id_negocio = negocio;
    if (q) where.nombre = { [Op.iLike]: `%${q}%` };

    const productos = await Producto.findAll({
      where,
      include: [
        { model: Negocio, as: 'negocio', attributes: ['id', 'nombre', 'logo_url'] },
        { model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ productos });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /productos/:id
 * Detalle de un producto
 */
const detalle = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id, {
      include: [
        { model: Negocio, as: 'negocio' },
        { model: Categoria, as: 'categoria' },
      ],
    });

    if (!producto || !producto.activo) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    return res.json({ producto });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /productos
 * Crea un producto. Verifica propiedad del negocio.
 */
const crear = async (req, res, next) => {
  try {
    const { nombre, descripcion, precio, stock, id_categoria } = req.body;

    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    let imagen_url = null;
    if (req.file) {
      imagen_url = await subirImagen(req.file.buffer);
    }

    const producto = await Producto.create({
      id_negocio: req.user.negocio.id,
      id_categoria,
      nombre,
      descripcion,
      precio: parseFloat(precio),
      stock: parseInt(stock) || 0,
      imagen_url,
    });

    return res.status(201).json({ producto });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /productos/:id
 * Edita un producto. Verifica propiedad.
 */
const editar = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id);

    if (!producto || !producto.activo) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    // Verificar propiedad
    if (!req.user.negocio || producto.id_negocio !== req.user.negocio.id) {
      return res.status(403).json({ error: 'No tienes permiso para editar este producto.' });
    }

    const { nombre, descripcion, precio, stock, id_categoria } = req.body;

    let imagen_url = producto.imagen_url;
    if (req.file) {
      imagen_url = await subirImagen(req.file.buffer);
    }

    await producto.update({
      nombre: nombre || producto.nombre,
      descripcion: descripcion !== undefined ? descripcion : producto.descripcion,
      precio: precio ? parseFloat(precio) : producto.precio,
      stock: stock !== undefined ? parseInt(stock) : producto.stock,
      id_categoria: id_categoria || producto.id_categoria,
      imagen_url,
    });

    return res.json({ producto });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /productos/:id
 * Soft delete: activo = false. Verifica propiedad.
 */
const eliminar = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id);

    if (!producto || !producto.activo) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    if (!req.user.negocio || producto.id_negocio !== req.user.negocio.id) {
      return res.status(403).json({ error: 'No tienes permiso para eliminar este producto.' });
    }

    await producto.update({ activo: false });

    return res.json({ mensaje: 'Producto eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, detalle, crear, editar, eliminar };
