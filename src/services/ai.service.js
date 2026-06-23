/**
 * ai.service.js
 * Genera descripciones de productos con IA.
 *
 * REGLA CRÍTICA:
 * - OpenAI GPT-4o es el servicio primario.
 * - Si OpenAI falla (cualquier error), reintenta automáticamente con Google Gemini.
 * - Las claves API solo se leen de process.env. Nunca hardcodeadas.
 * - Las llamadas son async. NUNCA usar await ai.service dentro de una transacción Sequelize.
 */

const OpenAI = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const PROMPT_SISTEMA = `Eres un experto en marketing digital para micro-emprendedores universitarios en Bolivia. 
Tu tarea es generar descripciones de productos cortas (máximo 3 oraciones), persuasivas y en español, 
que resalten el valor del producto para estudiantes universitarios. Usa un tono amigable y directo.`;

/**
 * @param {string} nombre - Nombre del producto
 * @param {string} caracteristicas - Características del producto
 * @returns {Promise<string>} Descripción generada
 */
const generarDescripcion = async (nombre, caracteristicas) => {
  const prompt = `Producto: "${nombre}"\nCaracterísticas: ${caracteristicas}\n\nGenera una descripción de marketing para este producto.`;

  // ── Intento 1: OpenAI GPT-4o ─────────────────────────────────────────────
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: PROMPT_SISTEMA },
        { role: 'user', content: prompt },
      ],
      max_tokens: 200,
      temperature: 0.7,
    });

    return completion.choices[0].message.content.trim();
  } catch (openAiError) {
    console.warn('[AI Service] OpenAI falló, usando Gemini como fallback:', openAiError.message);
  }

  // ── Fallback: Google Gemini ───────────────────────────────────────────────
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(`${PROMPT_SISTEMA}\n\n${prompt}`);
    const response = await result.response;

    return response.text().trim();
  } catch (geminiError) {
    console.error('[AI Service] Gemini también falló:', geminiError.message);
    throw new Error('El servicio de IA no está disponible en este momento. Inténtalo más tarde.');
  }
};

module.exports = { generarDescripcion };
