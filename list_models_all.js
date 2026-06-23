require('dotenv').config();
const https = require('https');

(async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  
  https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      const json = JSON.parse(data);
      console.log('Available models:');
      json.models.forEach(m => console.log(m.name));
    });
  }).on('error', console.error);
})();
