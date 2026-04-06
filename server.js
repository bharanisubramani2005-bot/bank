// server.js — Precision Editorial Finance Dashboard Backend
const express = require('express');
const cors = require('cors');
const { authenticate } = require('./middleware/auth');

// Initialize DB (creates tables + seeds on first run)
require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── GLOBAL MIDDLEWARE ────────────────────────────────────────────────────────
app.use(cors());                        // Allow all origins (tighten in production)
app.use(express.json());                // Parse JSON bodies
app.use(authenticate);                  // Attach req.user to every request

// ─── REQUEST LOGGER (dev only) ───────────────────────────────────────────────
app.use((req, res, next) => {
    const role = req.user?.role || 'guest';
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} — role:${role}`);
    next();
});

// ─── ROUTES ──────────────────────────────────────────────────────────────────
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/users', require('./routes/users'));
app.use('/api/dashboard', require('./routes/dashboard'));

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ─── ROOT ─────────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        name: 'Precision Editorial — Finance Dashboard API',
        version: '1.0.0',
        endpoints: {
            health: 'GET  /health',
            summary: 'GET  /api/dashboard/summary',
            categories: 'GET  /api/dashboard/categories',
            trends: 'GET  /api/dashboard/trends?months=6',
            insights: 'GET  /api/dashboard/insights',
            transactions: {
                list: 'GET    /api/transactions?type=&category=&from=&to=&search=&sort=&order=&page=&limit=',
                get: 'GET    /api/transactions/:id',
                create: 'POST   /api/transactions',
                update: 'PUT    /api/transactions/:id',
                delete: 'DELETE /api/transactions/:id',
            },
            users: {
                list: 'GET    /api/users',
                get: 'GET    /api/users/:id',
                create: 'POST   /api/users',
                updateRole: 'PUT    /api/users/:id/role',
                updateStatus: 'PUT  /api/users/:id/status',
                delete: 'DELETE /api/users/:id',
            },
        },
        auth: 'Pass x-user-id header with a valid user ID from the users table.',
    });
});

// ─── 404 HANDLER ──────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ─── GLOBAL ERROR HANDLER ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error', detail: err.message });
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║   Precision Editorial — Finance API          ║');
    console.log(`║   Running at http://localhost:${PORT}           ║`);
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');
    console.log('  GET  http://localhost:' + PORT + '/');
    console.log('  GET  http://localhost:' + PORT + '/api/dashboard/summary');
    console.log('  GET  http://localhost:' + PORT + '/api/transactions');
    console.log('');
});