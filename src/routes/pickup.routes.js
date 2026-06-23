const { Router } = require('express');
const { listarPorNegocio, crear, editar, eliminar } = require('../controllers/pickup.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.get('/negocio/:id', authMiddleware, listarPorNegocio);
router.post('/', authMiddleware, roleMiddleware, crear);
router.put('/:id', authMiddleware, roleMiddleware, editar);
router.delete('/:id', authMiddleware, roleMiddleware, eliminar);

module.exports = router;
