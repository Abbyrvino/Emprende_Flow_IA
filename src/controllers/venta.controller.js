const { Venta, DetalleVenta, Producto, Negocio, Usuario } = require('../models');
const { sequelize } = require('../models');
const { generarLink } = require('../services/whatsapp.service');

/**
 * POST /ventas
 * Crea una venta con estado 'Pendiente_WhatsApp'.
 * Retorna { id_venta, link_whatsapp }
 *
 * REGLA CRÍTICA: El stock NO se descuenta aquí.
 * REGLA CRÍTICA: El link se genera DESPUÉS de persistir la venta.
 */
const crear = async (req, res, next) => {
  try {
    const { id_vendedor, items, datos_cliente } = req.body;

    if (!id_vendedor || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'id_vendedor e items son requeridos.' });
    }

    // Obtener el vendedor para su whatsapp_number
    const vendedor = await Usuario.findByPk(id_vendedor, {
      attributes: ['id', 'whatsapp_number'],
    });

    if (!vendedor || !vendedor.whatsapp_number) {
      return res.status(400).json({ error: 'Vendedor no encontrado o sin número de WhatsApp.' });
    }

    // Verificar que todos los productos existen y están activos
    const ids = items.map((i) => i.id_producto);
    const productos = await Producto.findAll({
      where: { id: ids, activo: true },
    });

    if (productos.length !== ids.length) {
      return res.status(400).json({ error: 'Uno o más productos no existen o están inactivos.' });
    }

    const productosMap = {};
    productos.forEach((p) => { productosMap[p.id] = p; });

    // Transacción: INSERT venta + INSERT detalles (precio congelado)
    const { venta, detallesCreados } = await sequelize.transaction(async (t) => {
      const venta = await Venta.create({
        id_comprador: req.user.id,
        id_vendedor,
        estado: 'Pendiente_WhatsApp',
        datos_cliente: datos_cliente || null,
      }, { transaction: t });

      const detallesCreados = [];
      for (const item of items) {
        const producto = productosMap[item.id_producto];
        const detalle = await DetalleVenta.create({
          id_venta: venta.id,
          id_producto: item.id_producto,
          cantidad: item.cantidad,
          precio_unitario: producto.precio, // CONGELADO
        }, { transaction: t });

        detallesCreados.push({
          nombre: producto.nombre,
          cantidad: item.cantidad,
          precio_unitario: producto.precio,
        });
      }

      return { venta, detallesCreados };
    });

    // Generar link DESPUÉS de tener el id_venta confirmado
    const link_whatsapp = generarLink(venta, detallesCreados, vendedor.whatsapp_number);

    return res.status(201).json({ id_venta: venta.id, link_whatsapp });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /ventas/mias
 * Historial de compras del usuario autenticado
 */
const misCompras = async (req, res, next) => {
  try {
    const ventas = await Venta.findAll({
      where: { id_comprador: req.user.id },
      include: [
        {
          model: DetalleVenta,
          as: 'detalles',
          include: [{ model: Producto, as: 'producto', attributes: ['nombre', 'imagen_url'] }],
        },
        { model: Usuario, as: 'vendedor', attributes: ['nombre'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ ventas });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /ventas/recibidas
 * Pedidos recibidos en el negocio del emprendedor
 */
const recibidasNegocio = async (req, res, next) => {
  try {
    const ventas = await Venta.findAll({
      where: { id_vendedor: req.user.id },
      include: [
        {
          model: DetalleVenta,
          as: 'detalles',
          include: [{ model: Producto, as: 'producto', attributes: ['nombre', 'precio', 'imagen_url'] }],
        },
        { model: Usuario, as: 'comprador', attributes: ['nombre', 'email'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ ventas });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /ventas/:id/estado
 * Actualiza el estado de la venta.
 * REGLA CRÍTICA: Al confirmar → descuenta stock.
 */
const actualizarEstado = async (req, res, next) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['Confirmado', 'Cancelado'];

    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ error: 'Estado inválido. Usa: Confirmado o Cancelado.' });
    }

    const venta = await Venta.findByPk(req.params.id, {
      include: [{ model: DetalleVenta, as: 'detalles' }],
    });

    if (!venta) {
      return res.status(404).json({ error: 'Venta no encontrada.' });
    }

    if (venta.id_vendedor !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado para modificar esta venta.' });
    }

    if (venta.estado !== 'Pendiente_WhatsApp') {
      return res.status(409).json({ error: `La venta ya está en estado: ${venta.estado}.` });
    }

    await sequelize.transaction(async (t) => {
      await venta.update({ estado }, { transaction: t });

      // Solo al confirmar se descuenta el stock
      if (estado === 'Confirmado') {
        for (const detalle of venta.detalles) {
          await Producto.decrement('stock', {
            by: detalle.cantidad,
            where: { id: detalle.id_producto },
            transaction: t,
          });
        }
      }
    });

    return res.json({ mensaje: `Venta actualizada a: ${estado}.`, venta });
  } catch (error) {
    next(error);
  }
};

module.exports = { crear, misCompras, recibidasNegocio, actualizarEstado };
