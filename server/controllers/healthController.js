const mongoose = require('mongoose');

// GET /api/health  앱 및 DB 연결 상태
async function health(req, res) {
  const connected = mongoose.connection.readyState === 1;
  let db = connected ? 'connected' : 'disconnected';
  if (connected) {
    try {
      await mongoose.connection.db.admin().ping();
    } catch {
      db = 'error';
    }
  }
  const ok = db === 'connected';
  res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', db, time: new Date().toISOString() });
}

module.exports = { health };
