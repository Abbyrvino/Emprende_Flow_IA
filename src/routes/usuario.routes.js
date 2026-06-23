const { Router } = require('express');
const { update, crearNegocio } = require('../controllers/usuario.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = Router();

router.put('/:id', authMiddleware, update);
router.post('/:id/crear-negocio', authMiddleware, crearNegocio);

module.exports = router;
