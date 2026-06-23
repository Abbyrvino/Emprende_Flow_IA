const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  dialectOptions: {
    ssl: process.env.NODE_ENV === 'production'
      ? { require: true, rejectUnauthorized: false }
      : false,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 30000,
  },
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
});

module.exports = sequelize;
