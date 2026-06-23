require('dotenv').config();
const { Categoria } = require('../src/models');

const categorias = [
  { nombre: 'Alimentos y Bebidas' },
  { nombre: 'Artesanías y Manualidades' },
  { nombre: 'Flores y Plantas' },
  { nombre: 'Ropa y Accesorios' },
  { nombre: 'Tecnología y Electrónica' },
  { nombre: 'Libros y Material Educativo' },
  { nombre: 'Belleza y Cuidado Personal' },
  { nombre: 'Servicios' },
  { nombre: 'Juguetes y Entretenimiento' },
  { nombre: 'Salud y Bienestar' },
  { nombre: 'Hogar y Decoración' },
  { nombre: 'Arte y Diseño' },
  { nombre: 'Deporte y Fitness' },
  { nombre: 'Papelería y Oficina' },
  { nombre: 'Joyería y Bisutería' },
  { nombre: 'Mascotas' },
  { nombre: 'Música e Instrumentos' },
  { nombre: 'Fotografía' },
  { nombre: 'Eventos y Celebraciones' },
  { nombre: 'Otros' },
];

async function seed() {
  try {
    await Categoria.bulkCreate(categorias, { ignoreDuplicates: true });
    console.log('[Seed] 20 categorías insertadas correctamente.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error al insertar categorías:', error);
    process.exit(1);
  }
}

seed();
