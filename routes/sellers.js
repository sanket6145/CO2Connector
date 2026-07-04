const express = require('express');
const { db, genId } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendAdminEmail } = require('../mailer');
const { addNotification } = require('../notify');

const router = express.Router();

function rowToSeller(r) {
  return { ...r, category: JSON.parse(r.category || '[]') };
}

// PUBLIC: list approved sellers with filters
router.get('/', (req, res) => {
  try {
    const { city, category, search } = req.query;
    let rows = db.prepare(`SELECT * FROM sellers WHERE status = 'approved' ORDER BY createdAt DESC`).all();
    rows = rows.map(rowToSeller);
    if (city) rows = rows.filter(s => s.city.toLowerCase() === String(city).toLowerCase());
    if (category) rows = rows.filter(s => s.category.includes(category));
    if (search) {
      const q = String(search).toLowerCase();
      rows = rows.filter(s => (s.businessName + ' ' + s.city + ' ' + (s.desc || '')).toLowerCase().includes(q));
    }
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUBLIC: seller signup
router.post('/', (req, res) => {
  try {
    const b = req.body || {};
    const businessName = String(b.businessName || '').trim();
    const ownerName = String(b.ownerName || '').trim();
    const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
    const city = String(b.city || '').trim();
    const category = Array.isArray(b.category) ? b.category : [];
    const price = Number(b.price);

    if (!businessName) return res.status(400).json({ error: 'Business Name आवश्यक आहे' });
    if (!ownerName) return res.status(400).json({ error: 'Owner Name आवश्यक आहे' });
    if (phone.length !== 10) return res.status(400).json({ error: 'योग्य 10 अंकी Mobile Number टाका' });
    if (!city) return res.status(400).json({ error: 'City आवश्यक आहे' });
    if (category.length === 0) return res.status(400).json({ error: 'किमान एक Category निवडा' });
    if (!price || price <= 0) return res.status(400).json({ error: 'योग्य Price टाका' });

    const seller = {
      id: genId(),
      businessName, ownerName, phone,
      email: String(b.email || '').trim(),
      city, gst: String(b.gst || '').trim(),
      category, price,
      stock: b.stock ? Number(b.stock) : null,
      desc: String(b.desc || '').trim(),
      status: 'pending',
      createdAt: Date.now(),
    };

    db.prepare(`INSERT INTO sellers (id, businessName, ownerName, phone, email, city, gst, category, price, stock, desc, status, createdAt)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(seller.id, seller.businessName, seller.ownerName, seller.phone, seller.email, seller.city, seller.gst,
           JSON.stringify(seller.category), seller.price, seller.stock, seller.desc, seller.status, seller.createdAt);

    const msg = `नवीन Seller Registration: ${seller.businessName} (${seller.city}) — Owner: ${seller.ownerName}, Phone: ${seller.phone}`;
    addNotification('seller', 'नवीन Seller Registration', msg);
    sendAdminEmail('नवीन Seller Registration', msg);

    res.status(201).json(seller);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ADMIN: list all sellers
router.get('/admin/all', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM sellers ORDER BY createdAt DESC').all().map(rowToSeller);
  res.json(rows);
});

// ADMIN: update status
router.patch('/admin/:id', requireAuth, (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'अवैध Status' });
  }
  const info = db.prepare('UPDATE sellers SET status = ? WHERE id = ?').run(status, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Seller सापडला नाही' });
  res.json({ ok: true });
});

// ADMIN: delete seller
router.delete('/admin/:id', requireAuth, (req, res) => {
  const info = db.prepare('DELETE FROM sellers WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Seller सापडला नाही' });
  res.json({ ok: true });
});

module.exports = router;
