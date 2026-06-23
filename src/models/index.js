// REGLA CRÍTICA: Todas las asociaciones Sequelize se definen AQUÍ.
// Nunca dentro de los archivos individuales de modelos.

const sequelize = require('../config/database');

const Usuario    = require('./Usuario')(sequelize);
const Negocio    = require('./Negocio')(sequelize);
const Categoria  = require('./Categoria')(sequelize);
const Producto   = require('./Producto')(sequelize);
const Venta      = require('./Venta')(sequelize);
const DetalleVenta = require('./DetalleVenta')(sequelize);
const Catalogo   = require('./Catalogo')(sequelize);
const PickupPoint = require('./PickupPoint')(sequelize);

// ─── Asociaciones ────────────────────────────────────────────────────────────

// Usuario ↔ Negocio (1:1)
Usuario.hasOne(Negocio, { foreignKey: 'id_usuario', as: 'negocio' });
Negocio.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

// Negocio → Producto (1:N)
Negocio.hasMany(Producto, { foreignKey: 'id_negocio', as: 'productos' });
Producto.belongsTo(Negocio, { foreignKey: 'id_negocio', as: 'negocio' });

// Categoria → Producto (1:N)
Categoria.hasMany(Producto, { foreignKey: 'id_categoria', as: 'productos' });
Producto.belongsTo(Categoria, { foreignKey: 'id_categoria', as: 'categoria' });

// Venta → DetalleVenta (1:N)
Venta.hasMany(DetalleVenta, { foreignKey: 'id_venta', as: 'detalles' });
DetalleVenta.belongsTo(Venta, { foreignKey: 'id_venta', as: 'venta' });

// DetalleVenta → Producto (N:1)
DetalleVenta.belongsTo(Producto, { foreignKey: 'id_producto', as: 'producto' });
Producto.hasMany(DetalleVenta, { foreignKey: 'id_producto', as: 'detalles' });

// Negocio → Catalogo (1:N)
Negocio.hasMany(Catalogo, { foreignKey: 'id_negocio', as: 'catalogos' });
Catalogo.belongsTo(Negocio, { foreignKey: 'id_negocio', as: 'negocio' });

// Negocio → PickupPoint (1:N)
Negocio.hasMany(PickupPoint, { foreignKey: 'id_negocio', as: 'pickupPoints' });
PickupPoint.belongsTo(Negocio, { foreignKey: 'id_negocio', as: 'negocio' });

// Usuario → Venta (como comprador y como vendedor)
Usuario.hasMany(Venta, { foreignKey: 'id_comprador', as: 'compras' });
Venta.belongsTo(Usuario, { foreignKey: 'id_comprador', as: 'comprador' });

Usuario.hasMany(Venta, { foreignKey: 'id_vendedor', as: 'ventasRealizadas' });
Venta.belongsTo(Usuario, { foreignKey: 'id_vendedor', as: 'vendedor' });

// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  sequelize,
  Usuario,
  Negocio,
  Categoria,
  Producto,
  Venta,
  DetalleVenta,
  Catalogo,
  PickupPoint,
};
