const OpenAI = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const PROMPT_SISTEMA = `Eres un experto en marketing digital para micro-emprendedores universitarios en Bolivia.
Genera descripciones de productos cortas, persuasivas y en espanol.
Usa maximo 3 oraciones, tono amigable, natural y directo.
Si recibes una imagen, describe lo visible sin inventar detalles que no se vean.
Evita emojis y no uses comillas.`;

const crearPrompt = (nombre, caracteristicas, tieneImagen) => {
  const contextoImagen = tieneImagen
    ? 'Tambien se adjunta una imagen del producto. Usa lo visible para enriquecer la descripcion.'
    : 'No hay imagen adjunta. Usa solo los datos escritos.';

  return [
    `Producto: ${nombre}`,
    `Datos escritos: ${caracteristicas || 'Sin descripcion previa.'}`,
    contextoImagen,
    'Genera una descripcion lista para pegar en el catalogo. Ejemplo de estilo: Un girasol para un dia brillante.',
  ].join('\n');
};

const esImagenValida = (imagen) => {
  if (!imagen) return false;
  return imagen.startsWith('data:image/') || /^https?:\/\//.test(imagen);
};

const generarDescripcion = async (nombre, caracteristicas = '', imagen = '') => {
  const tieneImagen = esImagenValida(imagen);
  const prompt = crearPrompt(nombre, caracteristicas, tieneImagen);
  let errorOpenAI = null;

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const contenidoUsuario = [{ type: 'text', text: prompt }];

      if (tieneImagen) {
        contenidoUsuario.push({
          type: 'image_url',
          image_url: { url: imagen, detail: 'low' },
        });
      }

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: PROMPT_SISTEMA },
          { role: 'user', content: contenidoUsuario },
        ],
        max_tokens: 180,
        temperature: 0.75,
      });

      return completion.choices[0].message.content.trim();
    } catch (openAiError) {
      errorOpenAI = openAiError;
      console.warn('[AI Service] OpenAI fallo, usando Gemini como fallback:', openAiError.message);
    }
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(`${PROMPT_SISTEMA}\n\n${prompt}`);
    const response = await result.response;

    return response.text().trim();
  } catch (geminiError) {
    console.error('[AI Service] Gemini tambien fallo:', geminiError.message);
    throw new Error('No se pudo generar la descripcion.');
  }
};

module.exports = { generarDescripcion };
