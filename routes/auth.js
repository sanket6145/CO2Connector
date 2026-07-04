const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { JWT_SECRET, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const pass = String(req.body.password || '').trim();
    if (!email || !pass) return res.status(400).json({ error: 'Email आणि Password आवश्यक आहे' });

    const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
    if (!admin) return res.status(401).json({ error: 'चुकीचा Email किंवा Password' });

    const ok = bcrypt.compareSync(pass, admin.passwordHash);
    if (!ok) return res.status(401).json({ error: 'चुकीचा Email किंवा Password' });

    const token = jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email: admin.email, role: admin.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ email: req.admin.email, role: req.admin.role });
});

module.exports = router;
