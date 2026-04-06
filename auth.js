// middleware/auth.js
// Simulated auth via x-user-id header (replace with real JWT in production)

const db = require('../db');

/**
 * Attaches req.user from the x-user-id header.
 * If header is missing, defaults to a guest viewer session.
 */
function authenticate(req, res, next) {
    const userId = req.headers['x-user-id'];

    if (!userId) {
        // Default: unauthenticated viewer
        req.user = { id: null, name: 'Guest', role: 'viewer', status: 'active' };
        return next();
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
        return res.status(401).json({ error: 'User not found', code: 'INVALID_USER' });
    }
    if (user.status === 'inactive') {
        return res.status(403).json({ error: 'Account is inactive', code: 'ACCOUNT_INACTIVE' });
    }

    req.user = user;
    next();
}

/**
 * Role hierarchy: admin > analyst > viewer
 * requireRole('analyst') allows analyst AND admin.
 */
const ROLE_LEVELS = { viewer: 1, analyst: 2, admin: 3 };

function requireRole(minRole) {
    return (req, res, next) => {
        const userLevel = ROLE_LEVELS[req.user?.role] || 0;
        const minLevel = ROLE_LEVELS[minRole] || 99;

        if (userLevel < minLevel) {
            return res.status(403).json({
                error: `Access denied. Requires role: ${minRole} or higher.`,
                yourRole: req.user?.role || 'none',
                code: 'FORBIDDEN',
            });
        }
        next();
    };
}

module.exports = { authenticate, requireRole };