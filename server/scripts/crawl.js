// npm run crawl [-- --pages=3 --source=computing]
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Source = require('../models/Source');
const Notice = require('../models/Notice');
const SOURCE_SEEDS = require('../crawler/sources');
const { runCrawl } = require('../services/crawlService');

function arg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : undefined;
}

async function seedSources() {
  // 설정(name/type/config/enabled)만 갱신하고 상태 필드는 유지
  for (const s of SOURCE_SEEDS) {
    await Source.updateOne(
      { _id: s._id },
      { $set: { name: s.name, type: s.type, config: s.config, enabled: s.enabled } },
      { upsert: true }
    );
  }
}

(async () => {
  const started = Date.now();
  try {
    await connectDB();
    await Notice.syncIndexes(); // unique(source, originId) 등 인덱스 보장
    await seedSources();
    const results = await runCrawl({
      pages: arg('pages') ? Number(arg('pages')) : undefined,
      sourceIds: arg('source') ? arg('source').split(',') : undefined,
    });
    console.log('\n결과:');
    console.table(results);
    console.log(`총 공지 수: ${await Notice.estimatedDocumentCount()} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    process.exitCode = Array.isArray(results) && results.some((r) => !r.ok) ? 1 : 0;
  } catch (e) {
    console.error('수집 실패:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
