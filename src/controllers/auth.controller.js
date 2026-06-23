const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { Usuario, Negocio } = require('../models');

const SALT_ROUNDS = 10;

/**
 * Genera un JWT para el usuario dado
 */
const generarToken = (usuario) => {
  return jwt.sign(
    { id: usuario.id, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * POST /auth/register
 * Crea un usuario con rol='cliente'
 */
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { nombre, email, password } = req.body;

    const existente = await Usuario.findOne({ where: { email } });
    if (existente) {
      return res.status(409).json({ error: 'El email ya está registrado.' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const usuario = await Usuario.create({ nombre, email, password_hash });

    const token = generarToken(usuario);

    return res.status(201).json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/login
 * Retorna JWT + datos del usuario
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { email, password } = req.body;

    const usuario = await Usuario.findOne({
      where: { email },
      include: [{ model: Negocio, as: 'negocio' }],
    });

    if (!usuario) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValido) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = generarToken(usuario);

    return res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        whatsapp_number: usuario.whatsapp_number,
        negocio: usuario.negocio || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /auth/me
 * Retorna el usuario autenticado (con negocio incluido)
 */
const me = async (req, res) => {
  return res.json({
    usuario: {
      id: req.user.id,
      nombre: req.user.nombre,
      email: req.user.email,
      rol: req.user.rol,
      whatsapp_number: req.user.whatsapp_number,
      negocio: req.user.negocio || null,
    },
  });
};

module.exports = { register, login, me };
