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
                { email: "couple@fitinhome.com", password: "fitinhome", createdAt: new Date() }
            ], null, 2), 'utf8');
        }
        const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading local users.json:", err);
        return [];
    }
}

// Helper to save local users to JSON
function saveLocalUsers(users) {
    try {
        fs.writeFileSync(JSON_DB_PATH, JSON.stringify(users, null, 2), 'utf8');
    } catch (err) {
        console.error("Error saving local users.json:", err);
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
            console.log("✓ Connected to MongoDB successfully.");
            // Ensure unique index on email
            usersCollection.createIndex({ email: 1 }, { unique: 1 })
                .catch(err => console.error("Error creating MongoDB index:", err));
        })
        .catch(err => {
            console.error("⚠️ MongoDB connection failed. Using fallback local file database (users.json).", err);
        });
} else {
    console.log("💡 MONGODB_URI not provided. Using fallback local file database (users.json).");
    loadLocalUsers(); // Initialize the local file
}

// Helper to find a user
async function findUserByEmail(email) {
    const searchEmail = email.toLowerCase().trim();
    
    // Always support master user
    if (searchEmail === 'couple@fitinhome.com') {
        return { email: 'couple@fitinhome.com', password: 'fitinhome' };
    }

    if (usersCollection) {
        try {
            const dbPromise = usersCollection.findOne({ email: searchEmail });
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('MongoDB findOne timeout')), 4000)
            );
            return await Promise.race([dbPromise, timeoutPromise]);
        } catch (dbErr) {
            console.error("⚠️ MongoDB search error. Using fallback local search...", dbErr);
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
            console.log(`[DB] User ${newEmail} successfully saved to MongoDB.`);
            return;
        } catch (dbErr) {
            console.error("⚠️ Error saving to MongoDB. Saving locally as fallback...", dbErr);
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
    console.log(`[DB] User ${newEmail} successfully saved locally in fallback (users.json).`);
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
            console.log(`[DB] User ${searchEmail} deleted successfully from MongoDB.`);
            return;
        } catch (dbErr) {
            console.error("⚠️ Error deleting from MongoDB. Deleting locally as fallback...", dbErr);
        }
    }
    
    const users = loadLocalUsers();
    const updated = users.filter(u => u.email !== searchEmail);
    saveLocalUsers(updated);
    console.log(`[DB] User ${searchEmail} deleted locally in fallback.`);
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
                    from: 'Fit in Home <welcome@fitemcasa.shop>',
                    to: email,
                    subject: '🍳 Your Fit in Home Access Code is Active!',
                    html: `
                        <h2>Hello, ${name}!</h2>
                        <p>Your payment was confirmed and your access to the smart recipe generator <strong>Fit in Home</strong> is now active.</p>
                        <p><strong>Login Credentials:</strong></p>
                        <ul>
                            <li><strong>Email:</strong> ${email}</li>
                            <li><strong>Temporary Password:</strong> ${password}</li>
                        </ul>
                        <p>You can access the application from any device by clicking the link below:</p>
                        <p><a href="https://fit-in-home-app.onrender.com/" style="padding: 10px 20px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; display: inline-block;">Access Fit in Home</a></p>
                        <p><em>We recommend that you change your password after your first login.</em></p>
                    `
                }),
                signal: controller.signal
            });
            const data = await response.json();
            console.log('[RESEND EMAIL] Send email response:', data);
        } catch (err) {
            if (err.name === 'AbortError') {
                console.error('[RESEND EMAIL] Error: Resend API request timed out (5s limit).');
            } else {
                console.error('[RESEND EMAIL] Error sending welcome email:', err);
            }
        } finally {
            clearTimeout(timeoutId);
        }
    } else {
        console.log(`[EMAIL SEND SIMULATION] Sending welcome email to ${email}:
        Hello ${name}, here are your credentials:
        Email: ${email}
        Password: ${password}`);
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
    console.log('✓ Gemini API Key loaded successfully.');
} else {
    console.warn('⚠️ WARNING: GEMINI_API_KEY is not configured in your .env. Running in MOCK fallback mode.');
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

// Endpoint to generate recipe using Gemini 2.5 Flash
app.post('/api/generate-recipe', async (req, res) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const { ingredients, notes, goal, diet, level } = req.body;
    
    if (!ingredients || !Array.isArray(ingredients) || ingredients.length < 3) {
        return res.status(400).json({ error: 'Please select or add at least 3 ingredients.' });
    }
    
    // 1. Check daily limit
    const limit = checkAndIncrementLimit(ip);
    if (!limit.allowed) {
        return res.status(429).json({ 
            error: 'Daily generation limit reached.', 
            message: 'You have reached the maximum of 5 recipe generations per day for this demo.' 
        });
    }

    // 2. Mode check: If API key is missing, fall back to mock data
    if (!genAI) {
        console.log(`[MOCK MODE] Generating mock recipe for IP: ${ip}`);
        return setTimeout(() => {
            res.json({
                recipe: getMockRecipe(ingredients),
                remaining: limit.remaining,
                mock: true
            });
        }, 1500);
    }

    try {
        console.log(`[GEMINI API] Generating personalized recipe via Gemini 2.5 Flash for: ${ip}`);
        
        // Define model configuration with schema enforcement
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            generationConfig: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: 'object',
                    properties: {
                        title: { type: 'string', description: 'Creative and appetizing name of the recipe' },
                        prep_time: { type: 'integer', description: 'Total prep to plate time in minutes (maximum 10 minutes)' },
                        calories: { type: 'integer', description: 'Estimated calories per serving' },
                        macros: {
                          type: 'object',
                          properties: {
                            protein: { type: 'string', description: 'ex: 24g' },
                            carbohydrates: { type: 'string', description: 'ex: 12g' },
                            fat: { type: 'string', description: 'ex: 8g' }
                          },
                          required: ['protein', 'carbohydrates', 'fat']
                        },
                        used_ingredients: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'List with estimated quantities of the selected ingredients used'
                        },
                        directions: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'Short, straight-to-the-point, and ultra-practical step-by-step directions'
                        }
                    },
                    required: ['title', 'prep_time', 'calories', 'macros', 'used_ingredients', 'directions']
                }
            }
        });

        const systemPrompt = `You are the expert chef and nutritionist of the "Fit in Home" app.
Create a healthy, nutritious, and extremely delicious recipe for a couple.

CRITICAL DIET AND COOKING RULES:
1. ONLY use the following main ingredients provided by the user: ${ingredients.join(', ')}.
2. You may assume standard pantry items and seasonings are available (salt, black pepper, olive oil, garlic, water).
3. The total cooking/prep time MUST NOT exceed 10 minutes. It must be ultra-practical.
4. USER PROFILE FOR PERSONALIZATION:
   - Goal: ${goal || 'health'} (weight-loss, muscle-gain, or health). Adjust the macros (protein/carbohydrates) and calorie count accordingly.
   - Diet restriction: ${diet || 'none'} (vegetarian, vegan, gluten-free, lactose-free, or none). If vegetarian or vegan, ensure NO animal products are used in the recipe whatsoever, even if selected by mistake.
   - Cooking skill level: ${level || 'beginner'} (beginner, intermediate, or advanced). Adjust the complexity of the step-by-step instructions.
5. Strictly respond in the configured JSON schema (using English keys: title, prep_time, calories, macros, used_ingredients, directions).`;

        const prompt = `${systemPrompt}

Available ingredients in the fridge: ${ingredients.join(', ')}.
Additional couple notes: "${notes || 'None'}".
Selected profile - Goal: ${goal || 'Health'}, Restriction: ${diet || 'None'}, Kitchen skill: ${level || 'Beginner'}.`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const recipeData = JSON.parse(responseText);

        return res.json({
            recipe: recipeData,
            remaining: limit.remaining,
            mock: false
        });

    } catch (error) {
        console.error('Gemini API Error:', error);
        return res.status(500).json({ 
            error: 'Error generating the recipe.', 
            message: 'An error occurred during AI processing. Please try again.' 
        });
    }
});

// Fallback Mock Recipe Generator
function getMockRecipe(ingredients) {
    const list = ingredients.map(i => i.toLowerCase());
    return {
        title: "Express Protein Mix (Demo)",
        prep_time: 7,
        calories: 310,
        macros: {
            protein: "24g",
            carbohydrates: "10g",
            fat: "12g"
        },
        used_ingredients: list.map(i => `1 serving of ${i}`),
        directions: [
            "Heat a skillet with a drizzle of olive oil.",
            "Mix your selected ingredients and add them to the pan.",
            "Sauté over medium-high heat for 5 minutes, stirring well.",
            "Season with a pinch of salt and pepper, and serve hot for the couple."
        ]
    };
}

// Login Authentication Endpoint
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Please fill in all fields.' });
    }

    try {
        const user = await findUserByEmail(email);
        if (user && user.password === password) {
            return res.json({ success: true, email: user.email });
        } else {
            return res.status(401).json({ success: false, error: 'Incorrect email or password.' });
        }
    } catch (err) {
        console.error('User authentication error:', err);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
});

// Change Password Endpoint
app.post('/api/auth/change-password', async (req, res) => {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
        return res.status(400).json({ success: false, error: 'Please fill in all fields.' });
    }

    try {
        const user = await findUserByEmail(email);
        if (!user || user.password !== currentPassword) {
            return res.status(401).json({ success: false, error: 'Incorrect current password.' });
        }

        // Save updated user password to DB/local
        await saveUser(email, newPassword, user.plan || 'annual');
        console.log(`[AUTH] Password for user ${email} successfully changed.`);
        return res.json({ success: true, message: 'Password updated successfully.' });
    } catch (err) {
        console.error('Change password error:', err);
        return res.status(500).json({ success: false, error: 'Internal error changing password.' });
    }
});

// Kiwify Webhook Endpoint
app.post('/api/webhook-kiwify', async (req, res) => {
    const payload = req.body;
    console.log('[KIWIFY WEBHOOK] Received payload:', JSON.stringify(payload, null, 2));

    try {
        const orderStatus = (payload.order_status || payload.status || '').toLowerCase().trim();
        const customer = payload.Customer || payload.customer;
        const subscription = payload.Subscription || payload.subscription;

        console.log('[KIWIFY WEBHOOK] Status resolved:', orderStatus);
        console.log('[KIWIFY WEBHOOK] Customer details:', customer ? JSON.stringify(customer) : 'Not provided');

        if (!customer || !customer.email) {
            console.log('[KIWIFY WEBHOOK] Aborted: Customer email missing or invalid.');
            return res.status(400).json({ error: 'Invalid customer data in payload.' });
        }

        const email = customer.email.toLowerCase().trim();
        const planName = (subscription && subscription.plan && subscription.plan.name) || 'annual';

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
            console.log(`[KIWIFY WEBHOOK] User ${email} created/updated successfully with password: ${password}`);

            // Send welcoming email with credentials
            const clientName = customer.full_name || customer.name || 'Client';
            await sendAccessEmail(email, password, clientName);

            return res.json({ status: 'success', message: 'User registered successfully.' });
        } 
        
        const deleteStatuses = [
            'refunded', 'chargedback', 'canceled', 'subscription_canceled', 
            'overdue', 'unpaid', 'late', 'past_due', 'refused'
        ];
        
        const subStatus = (payload.subscription_status || '').toLowerCase().trim();
        if (deleteStatuses.includes(orderStatus) || deleteStatuses.includes(subStatus)) {
            // Remove user access if refunded, canceled or unpaid
            await deleteUserByEmail(email);
            console.log(`[KIWIFY WEBHOOK] Removed user ${email} access due to cancellation/overdue: ${orderStatus || subStatus}`);
            return res.json({ status: 'success', message: 'User access removed.' });
        }

        console.log(`[KIWIFY WEBHOOK] Status '${orderStatus}' ignored.`);
        return res.json({ status: 'ignored', message: `Order status '${orderStatus}' ignored.` });

    } catch (err) {
        console.error('[KIWIFY WEBHOOK] Error processing webhook:', err);
        return res.status(500).json({ error: 'Internal error processing webhook.' });
    }
});

app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`🚀 Fit in Home App (Gemini 2.5 Flash) running on port ${PORT}`);
    console.log(`👉 Access locally: http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});
