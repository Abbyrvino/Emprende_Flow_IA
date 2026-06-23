require('dotenv').config();

const app = require('./src/app');
const { sequelize } = require('./src/models');
const { iniciarJob } = require('./src/jobs/cancelPending.job');

const PORT = process.env.PORT || 3001;

const iniciar = async () => {
  try {
    // Verificar conexión a la BD
    await sequelize.authenticate();
    console.log('[DB] Conexión a PostgreSQL establecida correctamente.');

    // Sincronizar modelos (alter: true en dev actualiza columnas sin borrar datos)
    const alter = process.env.NODE_ENV === 'development';
    await sequelize.sync({ alter });
    console.log(`[DB] Modelos sincronizados (alter: ${alter}).`);

    // Iniciar cron job de cancelación de pedidos
    iniciarJob();

    // Arrancar el servidor
    app.listen(PORT, () => {
      console.log(`[Server] EMPRENDE-FLOW IA backend corriendo en http://localhost:${PORT}`);
      console.log(`[Server] Entorno: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    console.error('[Server] Error al iniciar:', error);
    process.exit(1);
  }
};

iniciar();
