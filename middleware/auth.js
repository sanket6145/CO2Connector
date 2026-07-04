const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login आवश्यक आहे (No token)' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.admin = payload; // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session संपली आहे, पुन्हा Login करा' });
  }
}

function requireSuperAdmin(req, res, next) {
  if (req.admin && req.admin.role === 'super_admin') return next();
  return res.status(403).json({ error: 'फक्त Super Admin ला हे करता येईल' });
}

module.exports = { requireAuth, requireSuperAdmin, JWT_SECRET };
