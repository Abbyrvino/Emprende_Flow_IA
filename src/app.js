const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes      = require('./routes/auth.routes');
const usuarioRoutes   = require('./routes/usuario.routes');
const negocioRoutes   = require('./routes/negocio.routes');
const categoriaRoutes = require('./routes/categoria.routes');
const productoRoutes  = require('./routes/producto.routes');
const ventaRoutes     = require('./routes/venta.routes');
const catalogoRoutes  = require('./routes/catalogo.routes');
const iaRoutes        = require('./routes/ia.routes');
const biRoutes        = require('./routes/bi.routes');
const pickupRoutes    = require('./routes/pickup.routes');

const app = express();

// ── Seguridad ────────────────────────────────────────────────────────────────
app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

// ── Parsers ──────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Rutas ────────────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/usuarios',      usuarioRoutes);
app.use('/api/negocios',      negocioRoutes);
app.use('/api/categorias',    categoriaRoutes);
app.use('/api/productos',     productoRoutes);
app.use('/api/ventas',        ventaRoutes);
app.use('/api/catalogos',     catalogoRoutes);
app.use('/api/ia',            iaRoutes);
app.use('/api/bi',            biRoutes);
app.use('/api/pickup-points', pickupRoutes);

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Middleware centralizado de errores ────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Error interno del servidor.' });
});

module.exports = app;
