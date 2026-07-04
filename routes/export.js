const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function toCSV(rows, headers) {
  const esc = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];
  rows.forEach(r => lines.push(headers.map(h => esc(r[h])).join(',')));
  return '\uFEFF' + lines.join('\r\n');
}

router.get('/sellers.csv', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM sellers ORDER BY createdAt DESC').all().map(s => ({
    BusinessName: s.businessName, OwnerName: s.ownerName, Phone: s.phone, Email: s.email, City: s.city,
    GST: s.gst, Category: JSON.parse(s.category || '[]').join('; '), Price: s.price, Stock: s.stock,
    Status: s.status, CreatedAt: new Date(s.createdAt).toLocaleString('en-IN'),
  }));
  const csv = toCSV(rows, ['BusinessName', 'OwnerName', 'Phone', 'Email', 'City', 'GST', 'Category', 'Price', 'Stock', 'Status', 'CreatedAt']);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="CO2Connect_Sellers_Report.csv"');
  res.send(csv);
});

router.get('/requests.csv', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM requests ORDER BY createdAt DESC').all().map(r => ({
    Name: r.name, Phone: r.phone, City: r.city, Category: r.category, Qty: r.qty,
    Urgency: r.urgency, Notes: r.notes, Status: r.status === 'completed' ? 'Delivery Completed' : 'Pending',
    CreatedAt: new Date(r.createdAt).toLocaleString('en-IN'),
  }));
  const csv = toCSV(rows, ['Name', 'Phone', 'City', 'Category', 'Qty', 'Urgency', 'Notes', 'Status', 'CreatedAt']);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="CO2Connect_Requests_Report.csv"');
  res.send(csv);
});

router.get('/stats', requireAuth, (req, res) => {
  const sellers = db.prepare('SELECT status FROM sellers').all();
  const requestsCount = db.prepare('SELECT COUNT(*) AS c FROM requests').get().c;
  res.json({
    total: sellers.length,
    pending: sellers.filter(s => s.status === 'pending').length,
    approved: sellers.filter(s => s.status === 'approved').length,
    requests: requestsCount,
  });
});

router.get('/public-stats', (req, res) => {
  const sellers = db.prepare(`SELECT city FROM sellers WHERE status='approved'`).all();
  const requestsCount = db.prepare('SELECT COUNT(*) AS c FROM requests').get().c;
  const cities = new Set(sellers.map(s => s.city));
  res.json({ suppliers: sellers.length, cities: cities.size, requests: requestsCount });
});

module.exports = router;
