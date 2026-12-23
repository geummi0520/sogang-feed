const { loadSources } = require('../services/sourceCatalog');
const { toPublicSource } = require('../services/sourceStatus');

// GET /api/sources  F-11 채널 및 공개 수집 상태
async function listSources(req, res) {
  const { list } = await loadSources();
  const now = new Date();
  res.json({ items: list.map((s) => toPublicSource(s, now)) });
}

module.exports = { listSources };
