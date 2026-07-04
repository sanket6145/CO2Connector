const nodemailer = require('nodemailer');
const { db } = require('./db');

function getSettings() {
  return db.prepare('SELECT * FROM settings WHERE id = 1').get();
}

async function sendAdminEmail(title, message) {
  try {
    const s = getSettings();
    if (!s || !s.enabled || !s.adminEmail || !s.smtpHost || !s.smtpUser || !s.smtpPass) {
      return; // email not configured, skip silently (in-app notification still works)
    }
    const transporter = nodemailer.createTransport({
      host: s.smtpHost,
      port: s.smtpPort || 587,
      secure: (s.smtpPort || 587) === 465,
      auth: { user: s.smtpUser, pass: s.smtpPass },
    });
    await transporter.sendMail({
      from: s.fromEmail || s.smtpUser,
      to: s.adminEmail,
      subject: title,
      text: message,
    });
  } catch (err) {
    console.error('Email send failed:', err.message);
  }
}

module.exports = { sendAdminEmail, getSettings };
