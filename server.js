const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { MongoClient } = require('mongodb');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Load environment variables from the project root .env
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Database Configuration (MongoDB Atlas or JSON File Fallback)
const mongoUri = process.env.MONGODB_URI;
let dbClient = null;
let usersCollection = null;
const JSON_DB_PATH = path.join(__dirname, 'users.json');

// Helper to load local users from JSON
function loadLocalUsers() {
    try {
        if (!fs.existsSync(JSON_DB_PATH)) {
            // Write initial database with the developer master credentials
            fs.writeFileSync(JSON_DB_PATH, JSON.stringify([
                { email: "casal@fitemcasa.com", password: "fitemcasa", createdAt: new Date() }
            ], null, 2), 'utf8');
        }
        const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Erro ao ler users.json local:", err);
        return [];
    }
}

// Helper to save local users to JSON
function saveLocalUsers(users) {
    try {
        fs.writeFileSync(JSON_DB_PATH, JSON.stringify(users, null, 2), 'utf8');
    } catch (err) {
        console.error("Erro ao gravar users.json local:", err);
    }
}

// Connect to MongoDB if MONGODB_URI is provided
if (mongoUri) {
    MongoClient.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 5000
    })
        .then(client => {
            dbClient = client;
            const db = client.db();
            usersCollection = db.collection('users');
            console.log("✓ Conectado ao MongoDB com sucesso.");
            // Ensure unique index on email
            usersCollection.createIndex({ email: 1 }, { unique: 1 })
                .catch(err => console.error("Erro ao criar índice no MongoDB:", err));
        })
        .catch(err => {
            console.error("⚠️ Falha inicial ao conectar ao MongoDB. Usando banco de dados local fallback (users.json).", err);
        });
} else {
    console.log("💡 MONGODB_URI não fornecida. Usando banco de dados local fallback (users.json).");
    loadLocalUsers(); // Initialize the local file
}

// Helper to find a user
async function findUserByEmail(email) {
    const searchEmail = email.toLowerCase().trim();
    
    // Always support master user
    if (searchEmail === 'casal@fitemcasa.com') {
        return { email: 'casal@fitemcasa.com', password: 'fitemcasa' };
    }

    if (usersCollection) {
        try {
            const dbPromise = usersCollection.findOne({ email: searchEmail });
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('MongoDB findOne timeout')), 4000)
            );
            return await Promise.race([dbPromise, timeoutPromise]);
        } catch (dbErr) {
            console.error("⚠️ Erro ao buscar no MongoDB. Usando busca local fallback...", dbErr);
        }
    }
    
    const users = loadLocalUsers();
    return users.find(u => u.email === searchEmail) || null;
}

// Helper to create/upsert a user
async function saveUser(email, password, plan = 'annual') {
    const newEmail = email.toLowerCase().trim();
    const newUser = {
        email: newEmail,
        password: password,
        plan: plan,
        createdAt: new Date(),
        status: 'active'
    };

    if (usersCollection) {
        try {
            const dbPromise = usersCollection.updateOne(
                { email: newEmail },
                { $set: newUser },
                { upsert: true }
            );
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('MongoDB updateOne timeout')), 4000)
            );
            await Promise.race([dbPromise, timeoutPromise]);
            console.log(`[DB] Usuário ${newEmail} salvo com sucesso no MongoDB.`);
            return;
        } catch (dbErr) {
            console.error("⚠️ Erro ao salvar no MongoDB. Salvando localmente como fallback...", dbErr);
        }
    }
    
    const users = loadLocalUsers();
    const existingIdx = users.findIndex(u => u.email === newEmail);
    if (existingIdx !== -1) {
        users[existingIdx] = newUser;
    } else {
        users.push(newUser);
    }
    saveLocalUsers(users);
    console.log(`[DB] Usuário ${newEmail} salvo localmente no fallback (users.json).`);
}

// Helper to delete/disable a user
async function deleteUserByEmail(email) {
    const searchEmail = email.toLowerCase().trim();
    if (usersCollection) {
        try {
            const dbPromise = usersCollection.deleteOne({ email: searchEmail });
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('MongoDB deleteOne timeout')), 4000)
            );
            await Promise.race([dbPromise, timeoutPromise]);
            console.log(`[DB] Usuário ${searchEmail} deletado com sucesso do MongoDB.`);
            return;
        } catch (dbErr) {
            console.error("⚠️ Erro ao deletar no MongoDB. Deletando localmente como fallback...", dbErr);
        }
    }
    
    const users = loadLocalUsers();
    const updated = users.filter(u => u.email !== searchEmail);
    saveLocalUsers(updated);
    console.log(`[DB] Usuário ${searchEmail} deletado localmente no fallback.`);
}

// Email Sender Helper (Resend or SMTP Fallback)
async function sendAccessEmail(email, password, name) {
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        try {
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${resendApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: 'Fit em Casa <boasvindas@fitemcasa.shop>',
                    to: email,
                    subject: '🍳 Seu acesso ao Fit em Casa foi liberado!',
                    html: `
                        <h2>Olá, ${name}!</h2>
                        <p>Seu pagamento foi confirmado e seu acesso ao gerador de receitas saudável <strong>Fit em Casa</strong> já está ativo.</p>
                        <p><strong>Dados de Login:</strong></p>
                        <ul>
                            <li><strong>E-mail:</strong> ${email}</li>
                            <li><strong>Senha Temporária:</strong> ${password}</li>
                        </ul>
                        <p>Você pode acessar o aplicativo de qualquer dispositivo clicando no link abaixo:</p>
                        <p><a href="https://fit-em-casa-app.onrender.com/" style="padding: 10px 20px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; display: inline-block;">Acessar o Fit em Casa</a></p>
                        <p><em>Recomendamos que você altere sua senha após o primeiro login.</em></p>
                    `
                }),
                signal: controller.signal
            });
            const data = await response.json();
            console.log('[RESEND EMAIL] Resposta do envio:', data);
        } catch (err) {
            if (err.name === 'AbortError') {
                console.error('[RESEND EMAIL] Erro: A requisição ao Resend expirou (timeout de 5s).');
            } else {
                console.error('[RESEND EMAIL] Erro ao enviar email de acesso:', err);
            }
        } finally {
            clearTimeout(timeoutId);
        }
    } else {
        console.log(`[EMAIL SEND SIMULATION] Envio de e-mail de acesso para ${email}:
        Olá ${name}, seus dados de acesso:
        E-mail: ${email}
        Senha: ${password}`);
    }
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Google Generative AI with the API Key
const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
let genAI = null;

if (apiKey && !apiKey.includes('xxxxxxxx')) {
    genAI = new GoogleGenerativeAI(apiKey);
    console.log('✓ Gemini API Key carregada com sucesso.');
} else {
    console.warn('⚠️ AVISO: GEMINI_API_KEY não configurada ou inválida no seu .env. O app funcionará em modo MOCK.');
}

// In-memory rate limiting database (keyed by IP address)
const rateLimitMap = new Map();

function checkAndIncrementLimit(ip) {
    const today = new Date().toDateString();
    
    if (!rateLimitMap.has(ip)) {
        rateLimitMap.set(ip, { date: today, count: 1 });
        return { allowed: true, count: 1, remaining: 4 };
    }
    
    const userLimit = rateLimitMap.get(ip);
    
    // If the date is different, reset the daily count
    if (userLimit.date !== today) {
        userLimit.date = today;
        userLimit.count = 1;
        rateLimitMap.set(ip, userLimit);
        return { allowed: true, count: 1, remaining: 4 };
    }
    
    if (userLimit.count >= 5) {
        return { allowed: false, count: userLimit.count, remaining: 0 };
    }
    
    userLimit.count++;
    rateLimitMap.set(ip, userLimit);
    return { allowed: true, count: userLimit.count, remaining: 5 - userLimit.count };
}

// Endpoint to check current remaining limit
app.get('/api/limit-status', (req, res) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const today = new Date().toDateString();
    const userLimit = rateLimitMap.get(ip);
    
    if (!userLimit || userLimit.date !== today) {
        return res.json({ count: 0, remaining: 5 });
    }
    
    return res.json({ count: userLimit.count, remaining: Math.max(0, 5 - userLimit.count) });
});

// Endpoint to generate recipe using Gemini 1.5 Flash
app.post('/api/generate-recipe', async (req, res) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const { ingredients, notes, goal, diet, level } = req.body;
    
    if (!ingredients || !Array.isArray(ingredients) || ingredients.length < 3) {
        return res.status(400).json({ error: 'Selecione ou adicione pelo menos 3 ingredientes.' });
    }
    
    // 1. Check daily limit
    const limit = checkAndIncrementLimit(ip);
    if (!limit.allowed) {
        return res.status(429).json({ 
            error: 'Limite diário excedido.', 
            message: 'Você atingiu o limite de 100 receitas geradas por dia para demonstração.' 
        });
    }

    // 2. Mode check: If API key is missing, fall back to mock data
    if (!genAI) {
        console.log(`[MOCK MODE] Gerando receita mockada para o IP: ${ip}`);
        return setTimeout(() => {
            res.json({
                recipe: getMockRecipe(ingredients),
                remaining: limit.remaining,
                mock: true
            });
        }, 1500);
    }

    try {
        console.log(`[GEMINI API] Gerando receita personalizada com Gemini 2.5 Flash para: ${ip}`);
        
        // Define model configuration with schema enforcement
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            generationConfig: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: 'object',
                    properties: {
                        titulo: { type: 'string', description: 'Nome criativo e apetitoso da receita' },
                        tempo_preparo: { type: 'integer', description: 'Tempo total do início ao prato em minutos (máximo 10 minutos)' },
                        calorias: { type: 'integer', description: 'Estimativa de calorias por porção' },
                        macros: {
                          type: 'object',
                          properties: {
                            proteina: { type: 'string', description: 'ex: 24g' },
                            carboidrato: { type: 'string', description: 'ex: 12g' },
                            gordura: { type: 'string', description: 'ex: 8g' }
                          },
                          required: ['proteina', 'carboidrato', 'gordura']
                        },
                        ingredientes_utilizados: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'Lista com quantidades estimadas dos ingredientes selecionados usados'
                        },
                        modo_preparo: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'Passo a passo curto, direto ao ponto e ultra prático'
                        }
                    },
                    required: ['titulo', 'tempo_preparo', 'calorias', 'macros', 'ingredientes_utilizados', 'modo_preparo']
                }
            }
        });

        const systemPrompt = `Você é o chef e nutricionista do aplicativo "Fit em Casa".
Crie uma receita saudável, nutritiva e muito saborosa para um casal.

REGRAS CRÍTICAS DE DIETA E PREPARO:
1. Use APENAS os seguintes ingredientes principais fornecidos pelo usuário: ${ingredients.join(', ')}.
2. Você pode assumir condimentos e itens básicos de despensa (sal, pimenta, azeite de oliva, alho, água).
3. O tempo de preparo total NÃO PODE passar de 10 minutos. Deve ser ultra prático.
4. PERFIL DO USUÁRIO PARA PERSONALIZAÇÃO:
   - Objetivo: ${goal || 'saude'} (emagrecimento, hipertrofia ou saude). Ajuste os macros (proteína/carboidrato) e a quantidade calórica de acordo com esse objetivo.
   - Restrição Alimentar: ${diet || 'nenhuma'} (vegetariano, vegano, sem-gluten, sem-lactose ou nenhuma). Se for vegano ou vegetariano, garanta que NENHUM produto animal seja usado na receita, mesmo que selecionado por engano.
   - Nível na Cozinha: ${level || 'iniciante'} (iniciante, intermediario ou avancado). Ajuste a complexidade das instruções do passo a passo.
5. Responda estritamente no esquema JSON configurado.`;

        const prompt = `${systemPrompt}

Ingredientes disponíveis na geladeira: ${ingredients.join(', ')}.
Observações adicionais do casal: "${notes || 'Nenhuma'}".
Perfil selecionado - Objetivo: ${goal || 'Manutenção'}, Restrição: ${diet || 'Nenhuma'}, Cozinha: ${level || 'Iniciante'}.`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const recipeData = JSON.parse(responseText);

        return res.json({
            recipe: recipeData,
            remaining: limit.remaining,
            mock: false
        });

    } catch (error) {
        console.error('Erro na API do Gemini:', error);
        return res.status(500).json({ 
            error: 'Erro ao gerar a receita.', 
            message: 'Ocorreu um erro no processamento da inteligência artificial. Tente novamente.' 
        });
    }
});

// Fallback Mock Recipe Generator
function getMockRecipe(ingredients) {
    const list = ingredients.map(i => i.toLowerCase());
    return {
        titulo: "Mix Proteico Express (Demonstração)",
        tempo_preparo: 7,
        calorias: 310,
        macros: {
            proteina: "24g",
            carboidrato: "10g",
            gordura: "12g"
        },
        ingredientes_utilizados: list.map(i => `1 porção de ${i}`),
        modo_preparo: [
            "Aqueça uma frigideira com um fio de azeite básico.",
            "Misture os ingredientes que você selecionou e adicione na panela.",
            "Grelhe em fogo médio-alto por 5 minutos mexendo bem.",
            "Finalize com uma pitada de sal e pimenta e sirva quente para o casal."
        ]
    };
}

// Login Authentication Endpoint
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Preencha todos os campos.' });
    }

    try {
        const user = await findUserByEmail(email);
        if (user && user.password === password) {
            return res.json({ success: true, email: user.email });
        } else {
            return res.status(401).json({ success: false, error: 'E-mail ou senha incorretos.' });
        }
    } catch (err) {
        console.error('Erro ao autenticar usuário:', err);
        return res.status(500).json({ success: false, error: 'Erro interno no servidor.' });
    }
});

// Change Password Endpoint
app.post('/api/auth/change-password', async (req, res) => {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
        return res.status(400).json({ success: false, error: 'Preencha todos os campos.' });
    }

    try {
        const user = await findUserByEmail(email);
        if (!user || user.password !== currentPassword) {
            return res.status(401).json({ success: false, error: 'Senha atual incorreta.' });
        }

        // Save updated user password to DB/local
        await saveUser(email, newPassword, user.plan || 'anual');
        console.log(`[AUTH] Senha do usuário ${email} alterada com sucesso.`);
        return res.json({ success: true, message: 'Senha alterada com sucesso.' });
    } catch (err) {
        console.error('Erro ao alterar senha:', err);
        return res.status(500).json({ success: false, error: 'Erro interno ao alterar senha.' });
    }
});

// Kiwify Webhook Endpoint
app.post('/api/webhook-kiwify', async (req, res) => {
    const payload = req.body;
    console.log('[KIWIFY WEBHOOK] Recebido payload:', JSON.stringify(payload, null, 2));

    try {
        const orderStatus = (payload.order_status || payload.status || '').toLowerCase().trim();
        const customer = payload.Customer || payload.customer;
        const subscription = payload.Subscription || payload.subscription;

        console.log('[KIWIFY WEBHOOK] Status resolvido:', orderStatus);
        console.log('[KIWIFY WEBHOOK] Dados do cliente:', customer ? JSON.stringify(customer) : 'Não fornecido');

        if (!customer || !customer.email) {
            console.log('[KIWIFY WEBHOOK] Abortado: Dados do cliente ausentes ou inválidos.');
            return res.status(400).json({ error: 'Dados do cliente inválidos no payload.' });
        }

        const email = customer.email.toLowerCase().trim();
        const planName = (subscription && subscription.plan && subscription.plan.name) || 'anual';

        const approvedStatuses = ['approved', 'paid', 'completed', 'active'];

        if (approvedStatuses.includes(orderStatus)) {
            // Generate a random 8-character password
            const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let password = '';
            for (let i = 0; i < 8; i++) {
                password += chars.charAt(Math.floor(Math.random() * chars.length));
            }

            // Save user to DB
            await saveUser(email, password, planName);
            console.log(`[KIWIFY WEBHOOK] Usuário ${email} criado/atualizado com sucesso com a senha: ${password}`);

            // Send welcoming email with credentials
            const clientName = customer.full_name || customer.name || 'Cliente';
            await sendAccessEmail(email, password, clientName);

            return res.json({ status: 'success', message: 'Usuário cadastrado com sucesso.' });
        } 
        
        const deleteStatuses = [
            'refunded', 'chargedback', 'canceled', 'subscription_canceled', 
            'overdue', 'unpaid', 'late', 'past_due', 'refused'
        ];
        
        const subStatus = (payload.subscription_status || '').toLowerCase().trim();
        if (deleteStatuses.includes(orderStatus) || deleteStatuses.includes(subStatus)) {
            // Remove user access if refunded, canceled or unpaid
            await deleteUserByEmail(email);
            console.log(`[KIWIFY WEBHOOK] Acesso do usuário ${email} removido devido a cancelamento/atraso: ${orderStatus || subStatus}`);
            return res.json({ status: 'success', message: 'Acesso do usuário removido.' });
        }

        console.log(`[KIWIFY WEBHOOK] Status '${orderStatus}' ignorado.`);
        return res.json({ status: 'ignored', message: `Status de pedido '${orderStatus}' ignorado.` });

    } catch (err) {
        console.error('[KIWIFY WEBHOOK] Erro ao processar:', err);
        return res.status(500).json({ error: 'Erro interno ao processar o webhook.' });
    }
});

app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`🚀 Fit em Casa App (Gemini 2.5 Flash) rodando na porta ${PORT}`);
    console.log(`👉 Acesse localmente: http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});
