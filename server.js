require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

require('./db'); // initializes DB, seeds demo data, creates super admin

const app = express();
app.use(cors());
app.use(express.json());

// serve the frontend
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/admin', require('./routes/auth'));
app.use('/api/sellers', require('./routes/sellers'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/admin/notifications', require('./routes/notifications'));
app.use('/api/admin/settings', require('./routes/settings'));
app.use('/api/admin/admins', require('./routes/admins'));
app.use('/api/admin/export', require('./routes/export'));
app.use('/api/stats', require('./routes/export')); // public-stats lives here too

app.get('/api/health', (req, res) => res.json({ ok: true, time: Date.now() }));

// fallback to index.html for any non-api route (SPA)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 CO2Connect backend running on http://localhost:${PORT}`);
});
