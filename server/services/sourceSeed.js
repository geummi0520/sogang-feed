// sources.js 설정을 DB에 반영(name/type/config/enabled만 갱신, 수집 상태 필드는 유지)하고 인덱스를 맞춘다.
const Source = require('../models/Source');
const Notice = require('../models/Notice');
const SOURCE_SEEDS = require('../crawler/sources');

async function prepareCrawl() {
  await Notice.syncIndexes(); // unique(source, originId) 등 인덱스 보장
  for (const s of SOURCE_SEEDS) {
    await Source.updateOne(
      { _id: s._id },
      { $set: { name: s.name, type: s.type, config: s.config, enabled: s.enabled } },
      { upsert: true }
    );
  }
}

module.exports = { prepareCrawl };
