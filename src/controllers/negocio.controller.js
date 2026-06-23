const { Negocio, Usuario, Producto, Categoria } = require('../models');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

/**
 * GET /negocios
 * Lista todos los negocios
 */
const listar = async (req, res, next) => {
  try {
    const negocios = await Negocio.findAll({
      include: [{ model: Usuario, as: 'usuario', attributes: ['nombre', 'email'] }],
      order: [['nombre', 'ASC']],
    });
    return res.json({ negocios });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /negocios/mio
 * Retorna el negocio propio del emprendedor con sus productos activos
 */
const mio = async (req, res, next) => {
  try {
    const negocio = await Negocio.findOne({
      where: { id_usuario: req.user.id },
      include: [
        {
          model: Producto,
          as: 'productos',
          where: { activo: true },
          required: false,
          include: [{ model: Categoria, as: 'categoria' }],
        },
        {
          model: Usuario,
          as: 'usuario',
          attributes: ['whatsapp_number'],
        }
      ],
    });

    if (!negocio) {
      return res.status(404).json({ error: 'No tienes un negocio registrado.' });
    }

    return res.json({ negocio });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /negocios/:id
 * Perfil público de un negocio
 */
const detalle = async (req, res, next) => {
  try {
    const negocio = await Negocio.findByPk(req.params.id, {
      include: [
        {
          model: Producto,
          as: 'productos',
          where: { activo: true },
          required: false,
          include: [{ model: Categoria, as: 'categoria' }],
        },
        { model: Usuario, as: 'usuario', attributes: ['nombre'] },
      ],
    });

    if (!negocio) {
      return res.status(404).json({ error: 'Negocio no encontrado.' });
    }

    return res.json({ negocio });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /negocios/mio
 * Actualiza nombre, descripción y logo del negocio propio
 */
const actualizar = async (req, res, next) => {
  try {
    const negocio = await Negocio.findOne({ where: { id_usuario: req.user.id } });
    if (!negocio) {
      return res.status(404).json({ error: 'No tienes un negocio registrado.' });
    }

    const { nombre, descripcion, whatsapp_number } = req.body;

    let logo_url = negocio.logo_url;

    // Upload de logo a Cloudinary si se adjuntó un archivo
    if (req.file) {
      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'emprendeflow/logos', resource_type: 'image' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });
      logo_url = uploadResult.secure_url;
    }

    await negocio.update({ nombre: nombre || negocio.nombre, descripcion, logo_url });

    if (whatsapp_number !== undefined) {
      const usuario = await Usuario.findByPk(req.user.id);
      if (usuario) {
        await usuario.update({ whatsapp_number });
      }
    }

    const updatedNegocio = await Negocio.findOne({
      where: { id_usuario: req.user.id },
      include: [{ model: Usuario, as: 'usuario', attributes: ['whatsapp_number'] }]
    });

    return res.json({ mensaje: 'Negocio actualizado.', negocio: updatedNegocio });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar, mio, detalle, actualizar };
