require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

(async () => {
  try {
    const genAI = new GoogleGenerativeAI('AIzaSyA_Fake_Key_For_Testing_1234567890');
    console.log('Fetching models with fake AIzaSy key...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('Hi');
    console.log(result.response.text());
  } catch (err) {
    console.error(err);
  }
})();
