/**
 * Verifica que el usuario tenga rol='emprendedor'.
 * SIEMPRE debe ir después de auth.middleware.js en la cadena.
 */
const roleMiddleware = (req, res, next) => {
  if (!req.user || req.user.rol !== 'emprendedor') {
    return res.status(403).json({ error: 'Acceso restringido. Se requiere rol de emprendedor.' });
  }
  next();
};

module.exports = roleMiddleware;
