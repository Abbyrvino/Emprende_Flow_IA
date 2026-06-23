const cron = require('node-cron');
const { Op } = require('sequelize');
const { Venta } = require('../models');

/**
 * Job programado: cada hora cancela ventas en 'Pendiente_WhatsApp' con más de 24h.
 * Expresión cron: '0 * * * *' (al inicio de cada hora)
 */
const iniciarJob = () => {
  cron.schedule('0 * * * *', async () => {
    try {
      const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

      const [cantidad] = await Venta.update(
        { estado: 'Cancelado' },
        {
          where: {
            estado: 'Pendiente_WhatsApp',
            createdAt: { [Op.lt]: hace24h },
          },
        }
      );

      if (cantidad > 0) {
        console.log(`[CronJob] ${cantidad} venta(s) cancelada(s) por timeout de 24h.`);
      }
    } catch (error) {
      console.error('[CronJob] Error al cancelar ventas pendientes:', error);
    }
  });

  console.log('[CronJob] Job de cancelación de pedidos iniciado (cada hora).');
};

module.exports = { iniciarJob };
