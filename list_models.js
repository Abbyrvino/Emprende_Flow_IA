require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

(async () => {
  try {
    const fetch = require('node-fetch') || globalThis.fetch;
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    console.log('Fetching available models for this API key...');
    const res = await fetch(url);
    const data = await res.json();
    if (data.models) {
      console.log('Available models:');
      data.models.forEach(m => console.log(`- ${m.name}`));
    } else {
      console.log('Error/No models:', data);
    }
  } catch (err) {
    console.error('Error fetching models:', err.message);
  }
})();
