const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { Usuario, Negocio } = require('../models');

const WHATSAPP_REGEX = /^[0-9]{7,15}$/;

const generarToken = (usuario) => {
  return jwt.sign(
    { id: usuario.id, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * PUT /usuarios/:id
 * Actualiza nombre, email o whatsapp_number del usuario propio
 */
const update = async (req, res, next) => {
  try {
    if (parseInt(req.params.id) !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado para modificar este usuario.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { nombre, email, whatsapp_number } = req.body;

    if (whatsapp_number && !WHATSAPP_REGEX.test(whatsapp_number)) {
      return res.status(400).json({ error: 'Formato de WhatsApp inválido. Solo dígitos, entre 7 y 15.' });
    }

    await req.user.update({ nombre, email, whatsapp_number });

    return res.json({ mensaje: 'Usuario actualizado.', usuario: req.user });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /usuarios/:id/crear-negocio
 * Transición cliente → emprendedor.
 * Requiere whatsapp_number. Crea el negocio y retorna JWT renovado.
 */
const crearNegocio = async (req, res, next) => {
  try {
    if (parseInt(req.params.id) !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado.' });
    }

    if (req.user.rol === 'emprendedor') {
      return res.status(409).json({ error: 'Ya eres emprendedor con un negocio activo.' });
    }

    const { nombre_negocio, descripcion, whatsapp_number } = req.body;

    if (!whatsapp_number || !WHATSAPP_REGEX.test(whatsapp_number)) {
      return res.status(400).json({ error: 'whatsapp_number requerido. Solo dígitos, entre 7 y 15. Ej: 59171234567' });
    }

    if (!nombre_negocio) {
      return res.status(400).json({ error: 'El nombre del negocio es requerido.' });
    }

    // Transacción: actualizar usuario + crear negocio
    const resultado = await require('../models').sequelize.transaction(async (t) => {
      await req.user.update({ rol: 'emprendedor', whatsapp_number }, { transaction: t });

      const negocio = await Negocio.create({
        id_usuario: req.user.id,
        nombre: nombre_negocio,
        descripcion: descripcion || null,
      }, { transaction: t });

      return negocio;
    });

    // Recargar usuario con negocio incluido
    const usuarioActualizado = await Usuario.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Negocio, as: 'negocio' }],
    });

    const token = generarToken(usuarioActualizado);

    return res.status(201).json({
      mensaje: 'Negocio creado exitosamente. Ahora eres emprendedor.',
      token,
      usuario: {
        id: usuarioActualizado.id,
        nombre: usuarioActualizado.nombre,
        email: usuarioActualizado.email,
        rol: usuarioActualizado.rol,
        whatsapp_number: usuarioActualizado.whatsapp_number,
        negocio: usuarioActualizado.negocio,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { update, crearNegocio };
