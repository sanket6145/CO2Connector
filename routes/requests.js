const express = require('express');
const { db, genId } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendAdminEmail } = require('../mailer');
const { addNotification } = require('../notify');

const router = express.Router();

// PUBLIC: submit a buyer request -> returns request + matching approved sellers
router.post('/', (req, res) => {
  try {
    const b = req.body || {};
    const name = String(b.name || '').trim();
    const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
    const city = String(b.city || '').trim();
    const category = String(b.category || '').trim();

    if (!name) return res.status(400).json({ error: 'नाव आवश्यक आहे' });
    if (phone.length !== 10) return res.status(400).json({ error: 'योग्य 10 अंकी Mobile Number टाका' });
    if (!city) return res.status(400).json({ error: 'City आवश्यक आहे' });
    if (!category) return res.status(400).json({ error: 'Category निवडा' });

    const request = {
      id: genId(),
      name, phone, city, category,
      qty: b.qty ? String(b.qty) : '-',
      urgency: String(b.urgency || ''),
      notes: String(b.notes || '').trim(),
      status: 'pending',
      createdAt: Date.now(),
    };

    db.prepare(`INSERT INTO requests (id, name, phone, city, category, qty, urgency, notes, status, createdAt)
                VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(request.id, request.name, request.phone, request.city, request.category, request.qty, request.urgency, request.notes, request.status, request.createdAt);

    const msg = `नवीन Buyer Request: ${request.name} (${request.city}) — ${request.category}, Qty: ${request.qty}, Phone: ${request.phone}`;
    addNotification('request', 'नवीन Buyer Request', msg);
    sendAdminEmail('नवीन Buyer Request', msg);

    // find matches
    let sellers = db.prepare(`SELECT * FROM sellers WHERE status = 'approved'`).all()
      .map(s => ({ ...s, category: JSON.parse(s.category || '[]') }));

    let matches = sellers.filter(s => s.category.includes(category) && s.city.toLowerCase() === city.toLowerCase());
    let matchType = 'exact';
    if (matches.length === 0) {
      matches = sellers.filter(s => s.category.includes(category));
      matchType = matches.length > 0 ? 'category_only' : 'none';
    }

    res.status(201).json({ request, matches, matchType });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ADMIN: list all requests
router.get('/admin/all', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM requests ORDER BY createdAt DESC').all();
  res.json(rows);
});

// ADMIN: update status
router.patch('/admin/:id', requireAuth, (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'completed'].includes(status)) return res.status(400).json({ error: 'अवैध Status' });
  const info = db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Request सापडली नाही' });
  res.json({ ok: true });
});

// ADMIN: delete
router.delete('/admin/:id', requireAuth, (req, res) => {
  const info = db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Request सापडली नाही' });
  res.json({ ok: true });
});

module.exports = router;
