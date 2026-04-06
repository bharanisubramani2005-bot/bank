// routes/transactions.js
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// ─── VALID VALUES ─────────────────────────────────────────────────────────────
const VALID_TYPES = ['income', 'expense'];
const VALID_CATEGORIES = ['Revenue', 'Assets', 'Operational', 'Marketing', 'Fees', 'Payroll', 'Other'];
const VALID_SORT = ['date', 'amount', 'name', 'created_at'];
const VALID_ORDER = ['asc', 'desc'];

// ─── GET /api/transactions ────────────────────────────────────────────────────
// Query params: type, category, from, to, search, sort, order, page, limit
router.get('/', (req, res) => {
    try {
        let {
            type, category, from, to, search,
            sort = 'date', order = 'desc',
            page = 1, limit = 20,
        } = req.query;

        // Validate sort/order to prevent SQL injection
        if (!VALID_SORT.includes(sort)) sort = 'date';
        if (!VALID_ORDER.includes(order)) order = 'desc';

        page = Math.max(1, parseInt(page) || 1);
        limit = Math.min(100, Math.max(1, parseInt(limit) || 20));
        const offset = (page - 1) * limit;

        // Build WHERE clauses dynamically
        const conditions = ['deleted = 0'];
        const params = [];

        if (type && VALID_TYPES.includes(type)) {
            conditions.push('type = ?');
            params.push(type);
        }
        if (category && VALID_CATEGORIES.includes(category)) {
            conditions.push('category = ?');
            params.push(category);
        }
        if (from) {
            conditions.push('date >= ?');
            params.push(from);
        }
        if (to) {
            conditions.push('date <= ?');
            params.push(to);
        }
        if (search) {
            conditions.push('(name LIKE ? OR notes LIKE ? OR category LIKE ?)');
            const like = `%${search}%`;
            params.push(like, like, like);
        }

        const where = 'WHERE ' + conditions.join(' AND ');

        // Total count for pagination
        const total = db.prepare(`SELECT COUNT(*) as c FROM transactions ${where}`).get(...params).c;

        // Fetch page
        const rows = db.prepare(`
      SELECT * FROM transactions ${where}
      ORDER BY ${sort} ${order.toUpperCase()}
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

        res.json({
            data: rows,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNext: page * limit < total,
                hasPrev: page > 1,
            },
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/transactions/:id ────────────────────────────────────────────────
router.get('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM transactions WHERE id = ? AND deleted = 0').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ data: row });
});

// ─── POST /api/transactions ───────────────────────────────────────────────────
router.post('/', requireRole('analyst'), (req, res) => {
    try {
        const { name, type, category, amount, date, notes = '', icon = 'receipt' } = req.body;

        // Validation
        const errors = [];
        if (!name || typeof name !== 'string' || name.trim().length < 2)
            errors.push('name is required (min 2 characters)');
        if (!VALID_TYPES.includes(type))
            errors.push(`type must be one of: ${VALID_TYPES.join(', ')}`);
        if (!VALID_CATEGORIES.includes(category))
            errors.push(`category must be one of: ${VALID_CATEGORIES.join(', ')}`);
        if (!amount || isNaN(amount) || Number(amount) <= 0)
            errors.push('amount must be a positive number');
        if (!date || isNaN(Date.parse(date)))
            errors.push('date must be a valid date (YYYY-MM-DD)');

        if (errors.length > 0)
            return res.status(400).json({ error: 'Validation failed', details: errors });

        const id = 'PE-' + uuidv4().split('-')[0].toUpperCase();
        db.prepare(`
      INSERT INTO transactions (id, name, type, category, amount, date, notes, icon, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name.trim(), type, category, Number(amount), date, notes, icon, req.user?.id || null);

        const created = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
        res.status(201).json({ message: 'Transaction created', data: created });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── PUT /api/transactions/:id ────────────────────────────────────────────────
router.put('/:id', requireRole('analyst'), (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM transactions WHERE id = ? AND deleted = 0').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Transaction not found' });

        const { name, type, category, amount, date, notes, icon } = req.body;

        // Only validate fields that were provided
        const errors = [];
        if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2))
            errors.push('name must be at least 2 characters');
        if (type !== undefined && !VALID_TYPES.includes(type))
            errors.push(`type must be one of: ${VALID_TYPES.join(', ')}`);
        if (category !== undefined && !VALID_CATEGORIES.includes(category))
            errors.push(`category must be one of: ${VALID_CATEGORIES.join(', ')}`);
        if (amount !== undefined && (isNaN(amount) || Number(amount) <= 0))
            errors.push('amount must be a positive number');
        if (date !== undefined && isNaN(Date.parse(date)))
            errors.push('date must be a valid date (YYYY-MM-DD)');

        if (errors.length > 0)
            return res.status(400).json({ error: 'Validation failed', details: errors });

        db.prepare(`
      UPDATE transactions SET
        name       = COALESCE(?, name),
        type       = COALESCE(?, type),
        category   = COALESCE(?, category),
        amount     = COALESCE(?, amount),
        date       = COALESCE(?, date),
        notes      = COALESCE(?, notes),
        icon       = COALESCE(?, icon),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
            name?.trim() ?? null, type ?? null, category ?? null,
            amount ? Number(amount) : null, date ?? null,
            notes ?? null, icon ?? null, req.params.id
        );

        const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
        res.json({ message: 'Transaction updated', data: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DELETE /api/transactions/:id  (soft delete) ─────────────────────────────
router.delete('/:id', requireRole('admin'), (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM transactions WHERE id = ? AND deleted = 0').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Transaction not found' });

        db.prepare(`UPDATE transactions SET deleted = 1, updated_at = datetime('now') WHERE id = ?`)
            .run(req.params.id);

        res.json({ message: 'Transaction deleted', id: req.params.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;