// routes/users.js
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

const VALID_ROLES = ['admin', 'analyst', 'viewer'];
const VALID_STATUSES = ['active', 'inactive'];

// ─── GET /api/users  (admin only) ─────────────────────────────────────────────
router.get('/', requireRole('admin'), (req, res) => {
    try {
        const { role, status } = req.query;
        const conditions = [];
        const params = [];

        if (role && VALID_ROLES.includes(role)) {
            conditions.push('role = ?');
            params.push(role);
        }
        if (status && VALID_STATUSES.includes(status)) {
            conditions.push('status = ?');
            params.push(status);
        }

        const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
        const users = db.prepare(`SELECT id, name, email, role, status, created_at FROM users ${where} ORDER BY created_at DESC`).all(...params);
        res.json({ data: users, total: users.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/users/:id ───────────────────────────────────────────────────────
router.get('/:id', requireRole('admin'), (req, res) => {
    const user = db.prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ data: user });
});

// ─── POST /api/users  (admin only) ────────────────────────────────────────────
router.post('/', requireRole('admin'), (req, res) => {
    try {
        const { name, email, role = 'viewer', status = 'active' } = req.body;

        const errors = [];
        if (!name || name.trim().length < 2) errors.push('name is required (min 2 characters)');
        if (!email || !email.includes('@')) errors.push('a valid email is required');
        if (!VALID_ROLES.includes(role)) errors.push(`role must be one of: ${VALID_ROLES.join(', ')}`);
        if (!VALID_STATUSES.includes(status)) errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);

        if (errors.length > 0)
            return res.status(400).json({ error: 'Validation failed', details: errors });

        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
        if (existing) return res.status(409).json({ error: 'A user with this email already exists' });

        const id = uuidv4();
        db.prepare('INSERT INTO users (id, name, email, role, status) VALUES (?,?,?,?,?)')
            .run(id, name.trim(), email.toLowerCase(), role, status);

        const created = db.prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?').get(id);
        res.status(201).json({ message: 'User created', data: created });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── PUT /api/users/:id/role  (admin only) ────────────────────────────────────
router.put('/:id/role', requireRole('admin'), (req, res) => {
    try {
        const { role } = req.body;
        if (!VALID_ROLES.includes(role))
            return res.status(400).json({ error: `role must be one of: ${VALID_ROLES.join(', ')}` });

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
        res.json({ message: 'Role updated', id: req.params.id, role });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── PUT /api/users/:id/status  (admin only) ──────────────────────────────────
router.put('/:id/status', requireRole('admin'), (req, res) => {
    try {
        const { status } = req.body;
        if (!VALID_STATUSES.includes(status))
            return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.params.id);
        res.json({ message: 'Status updated', id: req.params.id, status });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── DELETE /api/users/:id  (admin only) ──────────────────────────────────────
router.delete('/:id', requireRole('admin'), (req, res) => {
    try {
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        // Prevent self-deletion
        if (req.user && req.user.id === req.params.id)
            return res.status(400).json({ error: 'You cannot delete your own account' });

        db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
        res.json({ message: 'User deleted', id: req.params.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;