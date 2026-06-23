const { Router } = require('express');
const multer = require('multer');
const { listar, mio, detalle, actualizar } = require('../controllers/negocio.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', authMiddleware, listar);
router.get('/mio', authMiddleware, roleMiddleware, mio);
router.get('/:id', authMiddleware, detalle);
router.put('/mio', authMiddleware, roleMiddleware, upload.single('logo'), actualizar);

module.exports = router;
