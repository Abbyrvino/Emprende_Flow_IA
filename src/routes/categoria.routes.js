const { Router } = require('express');
const { listar } = require('../controllers/categoria.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = Router();

router.get('/', authMiddleware, listar);

module.exports = router;
