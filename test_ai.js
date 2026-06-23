require('dotenv').config();
const { generarDescripcion } = require('./src/services/ai.service');

(async () => {
  try {
    console.log('Testing generarDescripcion with keys from .env...');
    console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? 'Set (length: ' + process.env.OPENAI_API_KEY.length + ')' : 'Not set');
    console.log('GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? 'Set (length: ' + process.env.GEMINI_API_KEY.length + ')' : 'Not set');
    const res = await generarDescripcion('Pipa', 'Madera noble');
    console.log('\n--- SUCCESS ---');
    console.log('Result:', res);
  } catch (err) {
    console.error('\n--- FAILED ---');
    console.error('Caught error:', err);
  }
})();
