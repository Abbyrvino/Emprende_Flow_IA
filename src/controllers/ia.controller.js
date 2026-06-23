const { validationResult } = require('express-validator');
const { generarDescripcion } = require('../services/ai.service');

const descripcion = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { nombre, caracteristicas = '', imagen = '' } = req.body;

    const texto = await generarDescripcion(nombre, caracteristicas, imagen);

    return res.json({ descripcion: texto });
  } catch (error) {
    next(error);
  }
};

module.exports = { descripcion };
