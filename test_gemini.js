require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

(async () => {
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('Fetching models...');
    // The google generative ai SDK doesn't expose ListModels directly in early versions, but let's try calling an older model.
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent('Hi');
    console.log(result.response.text());
  } catch (err) {
    console.error(err);
  }
})();
