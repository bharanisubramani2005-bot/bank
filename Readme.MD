# Precision Editorial — Finance Dashboard

A full-stack finance dashboard system built as part of a frontend and backend engineering assessment. The project includes a polished mobile-first frontend interface connected to a live REST API backend with role-based access control, SQLite persistence, and continuous process management via PM2.

---

## Live Demo

| Layer    | URL                          |
|----------|------------------------------|
| Frontend | Open `index.html` in browser |
| Backend  | `http://localhost:3000`      |
| API Docs | `http://localhost:3000/`     |

---

## Project Structure

```
precision-editorial/
├── index.html                        ← Frontend (single file, all pages)
│
└── precision-editorial-backend/
    ├── server.js                     ← Express app entry point
    ├── db.js                         ← SQLite schema + seed data
    ├── ecosystem.config.js           ← PM2 process configuration
    ├── package.json
    ├── middleware/
    │   └── auth.js                   ← Role-based access control
    ├── routes/
    │   ├── transactions.js           ← CRUD for financial records
    │   ├── users.js                  ← User and role management
    │   └── dashboard.js              ← Summary, trends, insights
    ├── logs/
    │   ├── out.log                   ← PM2 stdout logs
    │   └── error.log                 ← PM2 error logs
    └── finance.db                    ← Auto-created SQLite database
```

---

## Tech Stack

### Frontend
| Concern        | Choice                        | Reason                                              |
|----------------|-------------------------------|-----------------------------------------------------|
| Markup         | HTML5                         | No build step, easy to run and submit               |
| Styling        | Tailwind CSS (CDN)            | Utility-first, rapid UI, glassmorphism support      |
| Icons          | Material Symbols (Google)     | Consistent icon set, lightweight                    |
| Fonts          | Manrope + Inter (Google)      | Headline + body pairing with strong visual contrast |
| Interactivity  | Vanilla JavaScript (ES2022)   | No framework overhead, async/await for API calls    |
| State          | In-memory JS + localStorage   | Simple, no Redux needed for this scope              |

### Backend
| Concern        | Choice                        | Reason                                              |
|----------------|-------------------------------|-----------------------------------------------------|
| Runtime        | Node.js v22                   | Non-blocking I/O, matches frontend JS ecosystem     |
| Framework      | Express 4                     | Minimal, well-documented, easy to structure         |
| Database       | SQLite via better-sqlite3     | Zero config, single file, synchronous API           |
| Auth           | Header-based (x-user-id)      | Simulated auth, easy to upgrade to JWT              |
| Process Mgmt   | PM2                           | Auto-restart, memory limits, log management         |
| ID Generation  | uuid v4                       | Collision-free unique IDs for users                 |

---

## Getting Started

### Prerequisites
- Node.js v18 or higher
- npm

### 1. Clone or download the project

```bash
git clone https://github.com/yourname/precision-editorial.git
cd precision-editorial
```

### 2. Install backend dependencies

```bash
cd precision-editorial-backend
npm install
```

### 3. Start the backend

**Option A — Simple (development):**
```bash
node server.js
```

**Option B — Continuous with PM2 (recommended):**
```bash
npm install -g pm2
npm run pm2:start
pm2 save
pm2 startup   # follow the printed command to enable auto-start on reboot
```

### 4. Open the frontend

Open `index.html` directly in your browser. No build step required.

> Make sure the backend is running on port 3000 before opening the frontend.
> If the backend is offline, a red banner appears at the top of the UI.

---

## PM2 Commands

```bash
npm run pm2:status      # check if app is running
npm run pm2:logs        # stream live logs
npm run pm2:restart     # restart after code changes
npm run pm2:stop        # pause the process
npm run pm2:monit       # real-time CPU and memory dashboard
```

---

## API Reference

Base URL: `http://localhost:3000/api`

### Authentication

All requests use a simulated auth header. Pass the ID of any user from the database:

```
x-user-id: <user-uuid>
```

Omitting the header grants guest Viewer access (read-only).

### Role Hierarchy

```
admin  >  analyst  >  viewer
```

| Role     | Permissions                                                  |
|----------|--------------------------------------------------------------|
| viewer   | Read transactions, view dashboard and insights               |
| analyst  | All viewer permissions + create and update transactions      |
| admin    | All analyst permissions + delete transactions, manage users  |

---

### Dashboard Endpoints

| Method | Path                        | Auth   | Description                                       |
|--------|-----------------------------|--------|---------------------------------------------------|
| GET    | `/api/dashboard/summary`    | Public | Total income, expenses, net balance, recent 5     |
| GET    | `/api/dashboard/categories` | Public | Category-wise breakdown with percentages          |
| GET    | `/api/dashboard/trends`     | Public | Monthly income vs expense (default last 6 months) |
| GET    | `/api/dashboard/insights`   | Public | Top spending category, top income source          |

**Trends query params:**
```
GET /api/dashboard/trends?months=6
```

---

### Transaction Endpoints

| Method | Path                    | Auth     | Description                         |
|--------|-------------------------|----------|-------------------------------------|
| GET    | `/api/transactions`     | Public   | List all transactions (paginated)   |
| GET    | `/api/transactions/:id` | Public   | Get a single transaction            |
| POST   | `/api/transactions`     | Analyst+ | Create a new transaction            |
| PUT    | `/api/transactions/:id` | Analyst+ | Update a transaction (partial)      |
| DELETE | `/api/transactions/:id` | Admin    | Soft-delete a transaction           |

**GET query params:**
```
type=income|expense
category=Revenue|Assets|Operational|Marketing|Fees|Payroll|Other
from=2024-01-01
to=2024-12-31
search=retainer
sort=date|amount|name|created_at
order=asc|desc
page=1
limit=20
```

**POST / PUT body:**
```json
{
  "name": "Office Rent",
  "type": "expense",
  "category": "Operational",
  "amount": 55000,
  "date": "2024-06-01",
  "notes": "Monthly office lease",
  "icon": "home_work"
}
```

---

### User Endpoints

| Method | Path                    | Auth  | Description              |
|--------|-------------------------|-------|--------------------------|
| GET    | `/api/users`            | Admin | List all users           |
| GET    | `/api/users/:id`        | Admin | Get a single user        |
| POST   | `/api/users`            | Admin | Create a new user        |
| PUT    | `/api/users/:id/role`   | Admin | Change a user's role     |
| PUT    | `/api/users/:id/status` | Admin | Activate / deactivate    |
| DELETE | `/api/users/:id`        | Admin | Permanently delete user  |

**POST body:**
```json
{
  "name": "Kiran Rao",
  "email": "kiran@precisioneditorial.in",
  "role": "analyst",
  "status": "active"
}
```

---

## Example curl Requests

```bash
# Health check
curl http://localhost:3000/health

# Dashboard summary (no auth needed)
curl http://localhost:3000/api/dashboard/summary

# Monthly trends for last 6 months
curl "http://localhost:3000/api/dashboard/trends?months=6"

# All transactions, sorted by amount descending
curl "http://localhost:3000/api/transactions?sort=amount&order=desc"

# Filter only expenses in the Operational category
curl "http://localhost:3000/api/transactions?type=expense&category=Operational"

# Search transactions
curl "http://localhost:3000/api/transactions?search=retainer"

# Create a transaction (requires analyst or admin user ID)
curl -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -H "x-user-id: <admin-id>" \
  -d '{"name":"Q4 Retainer","type":"income","category":"Revenue","amount":200000,"date":"2024-10-01"}'

# Delete a transaction (admin only)
curl -X DELETE http://localhost:3000/api/transactions/PE-90210 \
  -H "x-user-id: <admin-id>"

# List all users (admin only)
curl http://localhost:3000/api/users \
  -H "x-user-id: <admin-id>"
```

---

## Database Schema

### users
| Column     | Type | Notes                    |
|------------|------|--------------------------|
| id         | TEXT | UUID primary key         |
| name       | TEXT | Full name                |
| email      | TEXT | Unique                   |
| role       | TEXT | admin / analyst / viewer |
| status     | TEXT | active / inactive        |
| created_at | TEXT | ISO datetime             |

### transactions
| Column     | Type | Notes                        |
|------------|------|------------------------------|
| id         | TEXT | PE-XXXXXXXX format           |
| name       | TEXT | Description of transaction   |
| type       | TEXT | income / expense             |
| category   | TEXT | One of 7 valid categories    |
| amount     | REAL | Must be > 0                  |
| date       | TEXT | YYYY-MM-DD format            |
| notes      | TEXT | Optional                     |
| icon       | TEXT | Material Symbol icon name    |
| created_by | TEXT | User ID who created it       |
| created_at | TEXT | ISO datetime                 |
| updated_at | TEXT | ISO datetime                 |
| deleted    | INT  | 0 = active, 1 = soft deleted |

---

## Seed Data

On first run the database is auto-created and seeded with:

- **4 users** — 1 admin, 1 analyst, 2 viewers (one inactive)
- **10 transactions** — mix of income and expense across all categories, spanning Feb–May 2024

---

## Frontend Features

| Feature               | Detail                                                         |
|-----------------------|----------------------------------------------------------------|
| Dashboard Overview    | Summary cards (balance, income, expense) from live API         |
| Portfolio Trajectory  | SVG line chart with animated marker                            |
| Category Donut Chart  | Top 3 expense categories from live API                         |
| Recent Activity       | Last 5 transactions from `/api/dashboard/summary`              |
| Transactions History  | Paginated list with live search, filter, and sort              |
| Add Transaction       | Modal form (Admin only), POST to backend                       |
| Delete Transaction    | Per-row delete button (Admin only), soft delete on backend     |
| Role Switcher         | Header toggle — switches active user ID and enforces UI rules  |
| Analytics Page        | Insights, category breakdown bars, top income source           |
| Reports Page          | Live summary + Export CSV and Export JSON (fetched from API)   |
| Settings Page         | Dark mode toggle, live users list from backend                 |
| Sidebar Navigation    | Slide-in drawer with role switcher and all nav links           |
| Offline Banner        | Red banner if backend is unreachable — UI does not crash       |
| Dark Mode             | Full dark theme, persisted in localStorage                     |

---

## Assumptions Made

1. **Simulated authentication** — The `x-user-id` header replaces JWT tokens for simplicity. In production this would be replaced with a proper login flow issuing signed JWT tokens stored in httpOnly cookies.

2. **Soft deletes** — Transactions are never physically removed. The `deleted` flag preserves full audit history. A future admin panel could include a trash view to recover or permanently purge records.

3. **SQLite for persistence** — Chosen for zero-config local development. The same Express code can be migrated to PostgreSQL by replacing the driver and adjusting datetime functions.

4. **Partial updates** — PUT endpoints use `COALESCE(?, column)` so clients only need to send changed fields, avoiding overwriting existing data with nulls.

5. **Frontend user ID resolution** — On page load the frontend calls `GET /api/users` to resolve a real admin user ID. This ID is stored in localStorage and sent as `x-user-id` on every subsequent request.

6. **Icon field** — The `icon` field stores a Material Symbols name (e.g. `payments`, `shopping_bag`), keeping the backend loosely coupled from the frontend icon library while still letting the UI render meaningful icons.

---

## Error Response Format

All errors return a consistent JSON structure:

```json
{
  "error": "Human-readable message",
  "code": "MACHINE_READABLE_CODE",
  "details": ["field-level validation errors if applicable"]
}
```

| Status | Meaning                              |
|--------|--------------------------------------|
| 200    | Success                              |
| 201    | Resource created                     |
| 400    | Bad request / validation failure     |
| 401    | Missing or invalid user              |
| 403    | Insufficient role / inactive account |
| 404    | Resource not found                   |
| 409    | Conflict (e.g. duplicate email)      |
| 500    | Internal server error                |

---

## Optional Enhancements Implemented

- Soft delete with preserved audit history
- Pagination on transaction listing
- Full-text search across name, notes, and category
- Export to CSV and JSON
- Dark mode with localStorage persistence
- PM2 process management with memory limits and structured logging
- Offline detection banner in the frontend
- Skeleton loading states while API calls are in flight
- Role hierarchy middleware (viewer / analyst / admin)

---

## Author

**Bharani**  
Assessment Submission — Finance Dashboard (Frontend + Backend)