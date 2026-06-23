const { Router } = require('express');
const multer = require('multer');
const { listar, detalle, crear, editar, eliminar } = require('../controllers/producto.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', authMiddleware, listar);
router.get('/:id', authMiddleware, detalle);
router.post('/', authMiddleware, roleMiddleware, upload.single('imagen'), crear);
router.put('/:id', authMiddleware, roleMiddleware, upload.single('imagen'), editar);
router.delete('/:id', authMiddleware, roleMiddleware, eliminar);

module.exports = router;
