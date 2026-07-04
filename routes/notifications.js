const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM notifications ORDER BY createdAt DESC').all();
  res.json(rows);
});

router.post('/mark-read', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1').run();
  res.json({ ok: true });
});

router.delete('/', requireAuth, (req, res) => {
  db.prepare('DELETE FROM notifications').run();
  res.json({ ok: true });
});

module.exports = router;
