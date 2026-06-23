const { Router } = require('express');
const { body } = require('express-validator');
const { descripcion } = require('../controllers/ia.controller');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

const router = Router();

router.post(
  '/descripcion',
  authMiddleware,
  roleMiddleware,
  [
    body('nombre').notEmpty().withMessage('El nombre del producto es requerido.'),
    body('caracteristicas').notEmpty().withMessage('Las características son requeridas.'),
  ],
  descripcion
);

module.exports = router;
