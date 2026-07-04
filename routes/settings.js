const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  // don't leak smtp password back in full - but for admin's own settings form, it's ok to show since only admin sees it
  res.json(row);
});

router.post('/', requireAuth, (req, res) => {
  const b = req.body || {};
  const enabled = b.enabled ? 1 : 0;
  if (enabled && (!b.adminEmail || !b.smtpHost || !b.smtpUser || !b.smtpPass)) {
    return res.status(400).json({ error: 'Email चालू करण्यासाठी सर्व Fields भरा' });
  }
  db.prepare(`UPDATE settings SET adminEmail=?, smtpHost=?, smtpPort=?, smtpUser=?, smtpPass=?, fromEmail=?, enabled=? WHERE id=1`)
    .run(
      String(b.adminEmail || '').trim(),
      String(b.smtpHost || '').trim(),
      Number(b.smtpPort) || 587,
      String(b.smtpUser || '').trim(),
      String(b.smtpPass || '').trim(),
      String(b.fromEmail || '').trim(),
      enabled
    );
  res.json({ ok: true });
});

module.exports = router;
