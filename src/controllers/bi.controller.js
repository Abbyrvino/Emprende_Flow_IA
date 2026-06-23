const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../models');
const { Venta, DetalleVenta, Producto, Negocio } = require('../models');

/**
 * Calcula el rango de fechas según el periodo o festividad solicitada
 */
const calcularRango = (periodo) => {
  const ahora = new Date();
  const year = ahora.getFullYear();
  let desde = new Date(0);
  let hasta = ahora;

  switch (periodo) {
    case 'semana':
      desde = new Date(ahora.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'mes':
      desde = new Date(year, ahora.getMonth(), 1);
      break;
    case 'trimestre':
      desde = new Date(ahora.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case 'carnaval':
      desde = new Date(year, 1, 1); // Feb 1
      hasta = new Date(year, 2, 31); // Mar 31
      break;
    case 'dia_padre':
      desde = new Date(year, 2, 1); // Mar 1
      hasta = new Date(year, 2, 31); // Mar 31
      break;
    case 'dia_madre':
      desde = new Date(year, 4, 1); // May 1
      hasta = new Date(year, 4, 31); // May 31
      break;
    case 'dia_maestro':
      desde = new Date(year, 5, 1); // Jun 1
      hasta = new Date(year, 5, 30); // Jun 30
      break;
    case 'primavera_amor':
      desde = new Date(year, 8, 1); // Sep 1
      hasta = new Date(year, 8, 30); // Sep 30
      break;
    case 'navidad':
      desde = new Date(year, 11, 1); // Dic 1
      hasta = new Date(year, 11, 31); // Dic 31
      break;
    case 'todo':
    default:
      break;
  }
  return { desde, hasta };
};

/**
 * GET /bi/ventas-por-periodo?periodo=semana|mes|trimestre|todo
 * Retorna array de { fecha, total_ventas, ingresos }
 */
const ventasPorPeriodo = async (req, res, next) => {
  try {
    const periodo = req.query.periodo || 'mes';
    const { desde, hasta } = calcularRango(periodo);

    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const ventas = await Venta.findAll({
      where: {
        id_vendedor: req.user.id,
        estado: 'Confirmado',
        createdAt: { [Op.gte]: desde, [Op.lte]: hasta },
      },
      include: [{
        model: DetalleVenta,
        as: 'detalles',
        attributes: ['cantidad', 'precio_unitario'],
      }],
      order: [['createdAt', 'ASC']],
    });

    // Agrupar por fecha (día)
    const agrupado = {};
    ventas.forEach((venta) => {
      const fecha = venta.createdAt.toISOString().split('T')[0];
      if (!agrupado[fecha]) {
        agrupado[fecha] = { fecha, total_ventas: 0, ingresos: 0 };
      }
      agrupado[fecha].total_ventas += 1;
      agrupado[fecha].ingresos += venta.detalles.reduce(
        (sum, d) => sum + parseFloat(d.precio_unitario) * d.cantidad, 0
      );
    });

    const resultado = Object.values(agrupado).map((d) => ({
      ...d,
      ingresos: parseFloat(d.ingresos.toFixed(2)),
    }));

    return res.json({ datos: resultado });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /bi/top-productos
 * Top 10 productos más vendidos del negocio (por cantidad)
 */
const topProductos = async (req, res, next) => {
  try {
    const periodo = req.query.periodo || 'todo';
    const { desde, hasta } = calcularRango(periodo);

    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const resultado = await DetalleVenta.findAll({
      attributes: [
        'id_producto',
        [fn('SUM', col('cantidad')), 'total_vendido'],
        [fn('SUM', literal('cantidad * precio_unitario')), 'ingresos_totales'],
      ],
      include: [
        {
          model: Producto,
          as: 'producto',
          attributes: ['nombre', 'imagen_url', 'precio'],
          where: { id_negocio: req.user.negocio.id },
        },
        {
          model: Venta,
          as: 'venta',
          attributes: [],
          where: { 
            estado: 'Confirmado',
            createdAt: { [Op.gte]: desde, [Op.lte]: hasta }
          },
        },
      ],
      group: ['DetalleVenta.id_producto', 'producto.id'],
      order: [[fn('SUM', col('cantidad')), 'DESC']],
      limit: 10,
    });

    return res.json({ datos: resultado });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /bi/resumen
 * Métricas rápidas: total ventas, ingresos, pendientes
 */
const resumen = async (req, res, next) => {
  try {
    const periodo = req.query.periodo || 'todo';
    const { desde, hasta } = calcularRango(periodo);

    if (!req.user.negocio) {
      return res.status(403).json({ error: 'No tienes un negocio registrado.' });
    }

    const [confirmadas, pendientes, detallesConfirmados] = await Promise.all([
      Venta.count({ 
        where: { 
          id_vendedor: req.user.id, 
          estado: 'Confirmado',
          createdAt: { [Op.gte]: desde, [Op.lte]: hasta }
        } 
      }),
      Venta.count({ 
        where: { 
          id_vendedor: req.user.id, 
          estado: 'Pendiente_WhatsApp',
          createdAt: { [Op.gte]: desde, [Op.lte]: hasta }
        } 
      }),
      DetalleVenta.findAll({
        include: [{
          model: Venta,
          as: 'venta',
          attributes: [],
          where: { 
            id_vendedor: req.user.id, 
            estado: 'Confirmado',
            createdAt: { [Op.gte]: desde, [Op.lte]: hasta }
          },
        }],
        attributes: ['cantidad', 'precio_unitario'],
      }),
    ]);

    const ingresos_totales = detallesConfirmados.reduce(
      (sum, d) => sum + parseFloat(d.precio_unitario) * d.cantidad, 0
    );

    return res.json({
      resumen: {
        total_ventas_confirmadas: confirmadas,
        ventas_pendientes: pendientes,
        ingresos_totales: parseFloat(ingresos_totales.toFixed(2)),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { ventasPorPeriodo, topProductos, resumen };
