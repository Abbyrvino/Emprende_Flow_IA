const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PickupPoint = sequelize.define('PickupPoint', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_negocio: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    nombre: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    // Centro FICCT-UAGRM: -17.7837, -63.1806
    latitud: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: false,
    },
    longitud: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: false,
    },
    horario: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  }, {
    tableName: 'pickup_points',
    timestamps: true,
  });

  return PickupPoint;
};
