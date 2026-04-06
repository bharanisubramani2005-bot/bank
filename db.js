// db.js — SQLite database setup using better-sqlite3
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');

const db = new Database('./finance.db');

// ─── SCHEMA ──────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    role        TEXT NOT NULL DEFAULT 'viewer'  CHECK(role IN ('admin','analyst','viewer')),
    status      TEXT NOT NULL DEFAULT 'active'  CHECK(status IN ('active','inactive')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    type        TEXT NOT NULL  CHECK(type IN ('income','expense')),
    category    TEXT NOT NULL,
    amount      REAL NOT NULL  CHECK(amount > 0),
    date        TEXT NOT NULL,
    notes       TEXT DEFAULT '',
    icon        TEXT DEFAULT 'receipt',
    created_by  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
    deleted     INTEGER NOT NULL DEFAULT 0
  );
`);

// ─── SEED (only if tables are empty) ─────────────────────────────────────────
const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
if (userCount === 0) {
    const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, role, status) VALUES (?,?,?,?,?)
  `);
    insertUser.run(uuidv4(), 'Arjun Sharma', 'arjun@precisioneditorial.in', 'admin', 'active');
    insertUser.run(uuidv4(), 'Meera Nair', 'meera@precisioneditorial.in', 'analyst', 'active');
    insertUser.run(uuidv4(), 'Ravi Pillai', 'ravi@precisioneditorial.in', 'viewer', 'active');
    insertUser.run(uuidv4(), 'Divya Menon', 'divya@precisioneditorial.in', 'viewer', 'inactive');
    console.log('✅ Seeded users');
}

const txCount = db.prepare('SELECT COUNT(*) as c FROM transactions').get().c;
if (txCount === 0) {
    const ins = db.prepare(`
    INSERT INTO transactions (id, name, type, category, amount, date, notes, icon)
    VALUES (?,?,?,?,?,?,?,?)
  `);
    const seed = [
        ['PE-90210', 'Premium Apple Hardware', 'expense', 'Assets', 129900, '2024-05-24', 'MacBook Pro for design team', 'shopping_bag'],
        ['PE-90211', 'Corporate Retainer Q2', 'income', 'Revenue', 480000, '2024-05-22', 'Q2 retainer from client A', 'payments'],
        ['PE-90212', 'Blueprint Revision', 'expense', 'Assets', 124000, '2024-05-12', 'Architectural blueprint update', 'architecture'],
        ['PE-90213', 'Q3 Editorial Retainer', 'income', 'Revenue', 150000, '2024-05-11', 'Editorial services retainer', 'payments'],
        ['PE-90214', 'Legal Processing Fee', 'expense', 'Fees', 45000, '2024-05-09', 'Contract review charges', 'description'],
        ['PE-90215', 'Marketing Campaign', 'expense', 'Marketing', 32000, '2024-04-28', 'Social media campaign', 'campaign'],
        ['PE-90216', 'Office Rent', 'expense', 'Operational', 55000, '2024-04-01', 'Monthly office lease', 'home_work'],
        ['PE-90217', 'Freelance Design Work', 'income', 'Revenue', 85000, '2024-03-18', 'Logo & branding project', 'design_services'],
        ['PE-90218', 'Software Subscriptions', 'expense', 'Operational', 12000, '2024-03-10', 'Adobe, Figma, Notion', 'subscriptions'],
        ['PE-90219', 'Client Advance – Phase 2', 'income', 'Revenue', 200000, '2024-02-25', 'Project phase 2 advance', 'account_balance'],
    ];
    seed.forEach(row => ins.run(...row));
    console.log('✅ Seeded transactions');
}

module.exports = db;