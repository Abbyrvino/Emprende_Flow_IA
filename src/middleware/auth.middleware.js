const jwt = require('jsonwebtoken');
const { Usuario, Negocio } = require('../models');

/**
 * Verifica el JWT del header Authorization: Bearer <token>
 * Adjunta req.user con los datos del usuario (incluyendo negocio si es emprendedor)
 */
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token de autenticación requerido.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const usuario = await Usuario.findByPk(decoded.id, {
      attributes: { exclude: ['password_hash'] },
      include: [{ model: Negocio, as: 'negocio' }],
    });

    if (!usuario) {
      return res.status(401).json({ error: 'Usuario no encontrado.' });
    }

    req.user = usuario;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
};

module.exports = authMiddleware;
