// routes/dashboard.js
const express = require('express');
const db = require('../db');

const router = express.Router();

// ─── GET /api/dashboard/summary ──────────────────────────────────────────────
// Returns total income, expense, net balance, and transaction counts
router.get('/summary', (req, res) => {
    try {
        const income = db.prepare(`
      SELECT COALESCE(SUM(amount),0) as total, COUNT(*) as count
      FROM transactions WHERE type='income' AND deleted=0
    `).get();

        const expense = db.prepare(`
      SELECT COALESCE(SUM(amount),0) as total, COUNT(*) as count
      FROM transactions WHERE type='expense' AND deleted=0
    `).get();

        const recent = db.prepare(`
      SELECT * FROM transactions WHERE deleted=0
      ORDER BY date DESC, created_at DESC LIMIT 5
    `).all();

        res.json({
            data: {
                totalIncome: income.total,
                totalExpenses: expense.total,
                netBalance: income.total - expense.total,
                incomeCount: income.count,
                expenseCount: expense.count,
                totalTransactions: income.count + expense.count,
                recentActivity: recent,
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/dashboard/categories ───────────────────────────────────────────
// Returns breakdown by category (expenses) with totals and percentages
router.get('/categories', (req, res) => {
    try {
        const rows = db.prepare(`
      SELECT
        category,
        type,
        COUNT(*)             as count,
        COALESCE(SUM(amount),0) as total
      FROM transactions
      WHERE deleted = 0
      GROUP BY category, type
      ORDER BY total DESC
    `).all();

        // Total expenses for percentage calculation
        const totalExpense = db.prepare(`
      SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE type='expense' AND deleted=0
    `).get().t || 1;

        const categorized = rows.map(r => ({
            ...r,
            percentage: r.type === 'expense'
                ? Math.round((r.total / totalExpense) * 100)
                : null,
        }));

        res.json({ data: categorized });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/dashboard/trends ────────────────────────────────────────────────
// Returns monthly income vs expense for the last N months (default 6)
router.get('/trends', (req, res) => {
    try {
        const months = Math.min(24, Math.max(1, parseInt(req.query.months) || 6));

        const rows = db.prepare(`
      SELECT
        strftime('%Y-%m', date)  as month,
        type,
        COALESCE(SUM(amount),0)  as total,
        COUNT(*)                 as count
      FROM transactions
      WHERE deleted = 0
        AND date >= date('now', ? || ' months')
      GROUP BY month, type
      ORDER BY month ASC
    `).all(`-${months}`);

        // Build a clean month-keyed map
        const map = {};
        rows.forEach(r => {
            if (!map[r.month]) map[r.month] = { month: r.month, income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
            if (r.type === 'income') { map[r.month].income = r.total; map[r.month].incomeCount = r.count; }
            if (r.type === 'expense') { map[r.month].expense = r.total; map[r.month].expenseCount = r.count; }
        });

        const trend = Object.values(map).map(m => ({
            ...m,
            net: m.income - m.expense,
        }));

        res.json({ data: trend, months });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/dashboard/insights ─────────────────────────────────────────────
// Derived insights: top spending category, top income source, biggest transaction
router.get('/insights', (req, res) => {
    try {
        const topExpenseCategory = db.prepare(`
      SELECT category, SUM(amount) as total FROM transactions
      WHERE type='expense' AND deleted=0
      GROUP BY category ORDER BY total DESC LIMIT 1
    `).get();

        const topIncomeSource = db.prepare(`
      SELECT name, amount FROM transactions
      WHERE type='income' AND deleted=0
      ORDER BY amount DESC LIMIT 1
    `).get();

        const biggestExpense = db.prepare(`
      SELECT name, amount, date FROM transactions
      WHERE type='expense' AND deleted=0
      ORDER BY amount DESC LIMIT 1
    `).get();

        const thisMonth = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END),0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as expense
      FROM transactions
      WHERE deleted=0 AND strftime('%Y-%m', date) = strftime('%Y-%m','now')
    `).get();

        res.json({
            data: {
                topExpenseCategory,
                topIncomeSource,
                biggestExpense,
                thisMonth: {
                    income: thisMonth.income,
                    expense: thisMonth.expense,
                    net: thisMonth.income - thisMonth.expense,
                },
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;