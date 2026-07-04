const express = require('express');
const bcrypt = require('bcryptjs');
const { db, genId } = require('../db');
const { requireAuth, requireSuperAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT id, email, role, createdAt FROM admins ORDER BY createdAt ASC').all();
  res.json(rows);
});

router.post('/', requireAuth, requireSuperAdmin, (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const pass = String(req.body.password || '').trim();
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'योग्य Email टाका' });
  if (pass.length < 4) return res.status(400).json({ error: 'Password किमान 4 अक्षरी असावा' });

  const existing = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'हा Admin आधीच Add केलेला आहे' });

  const hash = bcrypt.hashSync(pass, 10);
  db.prepare(`INSERT INTO admins (id, email, passwordHash, role, createdAt) VALUES (?,?,?, 'admin', ?)`)
    .run(genId(), email, hash, Date.now());
  res.status(201).json({ ok: true });
});

router.delete('/:id', requireAuth, requireSuperAdmin, (req, res) => {
  const target = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'सापडला नाही' });
  if (target.role === 'super_admin') return res.status(403).json({ error: 'Super Admin काढता येत नाही' });
  db.prepare('DELETE FROM admins WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
