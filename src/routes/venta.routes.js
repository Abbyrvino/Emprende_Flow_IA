const { Router } = require('express');
const { crear, misCompras, recibidasNegocio, actualizarEstado } = require('../controllers/venta.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.post('/', authMiddleware, crear);
router.get('/mias', authMiddleware, misCompras);
router.get('/recibidas', authMiddleware, roleMiddleware, recibidasNegocio);
router.put('/:id/estado', authMiddleware, roleMiddleware, actualizarEstado);

module.exports = router;
