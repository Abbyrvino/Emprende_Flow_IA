const { validationResult } = require('express-validator');
const { generarDescripcion } = require('../services/ai.service');

/**
 * POST /ia/descripcion
 * Genera una descripción de marketing para un producto.
 * OpenAI primario, Gemini fallback automático.
 */
const descripcion = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { nombre, caracteristicas } = req.body;

    // REGLA CRÍTICA: llamada IA es async y NO está dentro de ninguna transacción
    const texto = await generarDescripcion(nombre, caracteristicas);

    return res.json({ descripcion: texto });
  } catch (error) {
    next(error);
  }
};

module.exports = { descripcion };
