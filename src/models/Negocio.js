const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Negocio = sequelize.define('Negocio', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    nombre: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    logo_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
  }, {
    tableName: 'negocios',
    timestamps: true,
  });

  return Negocio;
};
