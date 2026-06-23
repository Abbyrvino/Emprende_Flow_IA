const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Venta = sequelize.define('Venta', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_comprador: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    id_vendedor: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    estado: {
      type: DataTypes.ENUM('Pendiente_WhatsApp', 'Confirmado', 'Cancelado'),
      allowNull: false,
      defaultValue: 'Pendiente_WhatsApp',
    },
    datos_cliente: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
  }, {
    tableName: 'ventas',
    timestamps: true,
  });

  return Venta;
};
