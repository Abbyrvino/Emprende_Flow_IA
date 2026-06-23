const { PickupPoint, Negocio } = require('../models');

/**
 * GET /pickup-points/negocio/:id
 * Lista los pickup points activos de un negocio
 */
const listarPorNegocio = async (req, res, next) => {
  try {
    const puntos = await PickupPoint.findAll({
      where: { id_negocio: req.params.id, activo: true },
      order: [['nombre', 'ASC']],
    });
    return res.json({ puntos });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /pickup-points
 * Crea un nuevo punto de entrega
 */
const crear = async (req, res, next) => {
  try {
    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const { nombre, latitud, longitud, horario } = req.body;

    if (!nombre || latitud === undefined || longitud === undefined) {
      return res.status(400).json({ error: 'nombre, latitud y longitud son requeridos.' });
    }

    const punto = await PickupPoint.create({
      id_negocio: req.user.negocio.id,
      nombre,
      latitud: parseFloat(latitud),
      longitud: parseFloat(longitud),
      horario: horario || null,
    });

    return res.status(201).json({ punto });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /pickup-points/:id
 * Edita un punto de entrega. Verifica propiedad.
 */
const editar = async (req, res, next) => {
  try {
    const punto = await PickupPoint.findByPk(req.params.id);

    if (!punto) {
      return res.status(404).json({ error: 'Punto no encontrado.' });
    }

    if (!req.user.negocio || punto.id_negocio !== req.user.negocio.id) {
      return res.status(403).json({ error: 'No autorizado para modificar este punto.' });
    }

    const { nombre, latitud, longitud, horario, activo } = req.body;

    await punto.update({
      nombre: nombre || punto.nombre,
      latitud: latitud !== undefined ? parseFloat(latitud) : punto.latitud,
      longitud: longitud !== undefined ? parseFloat(longitud) : punto.longitud,
      horario: horario !== undefined ? horario : punto.horario,
      activo: activo !== undefined ? activo : punto.activo,
    });

    return res.json({ punto });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /pickup-points/:id
 * Elimina un punto de entrega. Verifica propiedad.
 */
const eliminar = async (req, res, next) => {
  try {
    const punto = await PickupPoint.findByPk(req.params.id);

    if (!punto) {
      return res.status(404).json({ error: 'Punto no encontrado.' });
    }

    if (!req.user.negocio || punto.id_negocio !== req.user.negocio.id) {
      return res.status(403).json({ error: 'No autorizado para eliminar este punto.' });
    }

    await punto.destroy();

    return res.json({ mensaje: 'Punto de entrega eliminado.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { listarPorNegocio, crear, editar, eliminar };
