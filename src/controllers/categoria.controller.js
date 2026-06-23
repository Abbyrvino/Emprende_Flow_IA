const { Categoria } = require('../models');

/**
 * GET /categorias
 * Lista las 20 categorías predefinidas
 */
const listar = async (req, res, next) => {
  try {
    const categorias = await Categoria.findAll({ order: [['nombre', 'ASC']] });
    return res.json({ categorias });
  } catch (error) {
    next(error);
  }
};

module.exports = { listar };
