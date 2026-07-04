const { db, genId } = require('./db');

function addNotification(type, title, message) {
  db.prepare(`INSERT INTO notifications (id, type, title, message, read, createdAt) VALUES (?,?,?,?,0,?)`)
    .run(genId(), type, title, message, Date.now());
}

module.exports = { addNotification };
