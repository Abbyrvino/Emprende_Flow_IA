const { Router } = require('express');
const { generar, listar, descargar, eliminar } = require('../controllers/catalogo.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.post('/generar', authMiddleware, roleMiddleware, generar);
router.get('/', authMiddleware, roleMiddleware, listar);
router.get('/:id/descargar', authMiddleware, roleMiddleware, descargar);
router.delete('/:id', authMiddleware, roleMiddleware, eliminar);

module.exports = router;
