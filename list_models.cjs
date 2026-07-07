const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
console.log('Chave carregada:', apiKey ? apiKey.substring(0, 10) + '...' : 'NENHUMA');

async function run() {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.models) {
      const names = data.models.map(m => m.name);
      console.log('Modelos disponíveis:', names);
    } else {
      console.log('Nenhum modelo retornado ou erro:', data);
    }
  } catch (err) {
    console.error('Erro no script:', err);
  }
}
run();
