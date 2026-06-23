const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Catalogo = sequelize.define('Catalogo', {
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
      allowNull: true,
    },
    url_pdf: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
  }, {
    tableName: 'catalogos',
    timestamps: true,
  });

  return Catalogo;
};
