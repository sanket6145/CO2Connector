const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const DB_PATH = process.env.DB_PATH || './data/co2connect.db';
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS sellers (
  id TEXT PRIMARY KEY,
  businessName TEXT NOT NULL,
  ownerName TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  city TEXT NOT NULL,
  gst TEXT,
  category TEXT NOT NULL, -- JSON array
  price REAL NOT NULL,
  stock INTEGER,
  desc TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  category TEXT NOT NULL,
  qty TEXT,
  urgency TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | completed
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin', -- super_admin | admin
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  adminEmail TEXT,
  smtpHost TEXT,
  smtpPort INTEGER,
  smtpUser TEXT,
  smtpPass TEXT,
  fromEmail TEXT,
  enabled INTEGER NOT NULL DEFAULT 0
);
`);

// ensure single settings row exists
const settingsRow = db.prepare('SELECT * FROM settings WHERE id = 1').get();
if (!settingsRow) {
  db.prepare(`INSERT INTO settings (id, adminEmail, smtpHost, smtpPort, smtpUser, smtpPass, fromEmail, enabled)
              VALUES (1, '', '', 587, '', '', '', 0)`).run();
}

// ensure super admin exists (from env)
function genId() {
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function ensureSuperAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@co2connect.in').toLowerCase().trim();
  const pass = process.env.ADMIN_PASS || 'admin123';
  const existing = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!existing) {
    const hash = bcrypt.hashSync(pass, 10);
    db.prepare(`INSERT INTO admins (id, email, passwordHash, role, createdAt) VALUES (?, ?, ?, 'super_admin', ?)`)
      .run(genId(), email, hash, Date.now());
    console.log(`✔ Super admin created: ${email}`);
  }
}
ensureSuperAdmin();

// seed demo sellers/requests only if DB is empty (first run)
function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM sellers').get().c;
  if (count > 0) return;
  const demoSellers = [
    ['Shivaji Gas Traders', 'Shivaji Pawar', '9876500001', '', 'Pune', '', ['DJ', 'Birthday', 'Wedding'], 900, 60, 'Food grade CO2, quick delivery for events', 'approved'],
    ['Kolhapur CO2 Suppliers', 'Anil Jadhav', '9876500002', '', 'Kolhapur', '', ['Hotel', 'Beverage', 'Food'], 850, 40, 'Bulk tank & cylinder supply for hotels and breweries', 'approved'],
    ['FrostPack Dry Ice', 'Meera Kulkarni', '9876500003', '', 'Mumbai', '', ['DryIce', 'Food'], 70, 200, 'Dry ice blocks & pellets, same-day delivery', 'approved'],
    ['Nagpur Industrial Gases', 'Rakesh Deshmukh', '9876500004', '', 'Nagpur', '', ['Industrial', 'FireSafety', 'Medical'], 1100, 25, 'Welding grade & fire safety CO2 cylinders', 'approved'],
    ['Satara Party Supplies', 'Pooja More', '9876500005', '', 'Satara', '', ['DJ', 'Wedding'], 950, 15, 'CO2 jet effect cylinders for DJ & wedding events', 'pending'],
  ];
  const insert = db.prepare(`INSERT INTO sellers (id, businessName, ownerName, phone, email, city, gst, category, price, stock, desc, status, createdAt)
                              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  demoSellers.forEach((s, idx) => {
    insert.run(genId(), s[0], s[1], s[2], s[3], s[4], s[5], JSON.stringify(s[6]), s[7], s[8], s[9], s[10], Date.now() - (idx + 1) * 86400000);
  });

  db.prepare(`INSERT INTO requests (id, name, phone, city, category, qty, urgency, notes, status, createdAt)
              VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(genId(), 'Rohit Sharma', '9822011122', 'Pune', 'Birthday', '10', 'Tomorrow', '100 लोकांची Birthday Party', 'pending', Date.now() - 36000000);

  console.log('✔ Demo data seeded');
}
seedIfEmpty();

module.exports = { db, genId };
