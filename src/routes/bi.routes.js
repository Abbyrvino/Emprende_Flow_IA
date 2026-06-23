const { Router } = require('express');
const { ventasPorPeriodo, topProductos, resumen } = require('../controllers/bi.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/ventas-por-periodo', authMiddleware, roleMiddleware, ventasPorPeriodo);
router.get('/top-productos', authMiddleware, roleMiddleware, topProductos);
router.get('/resumen', authMiddleware, roleMiddleware, resumen);

module.exports = router;
