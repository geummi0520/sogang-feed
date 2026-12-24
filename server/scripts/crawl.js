// npm run crawl [-- --pages=3 --source=computing]
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Notice = require('../models/Notice');
const { runCrawl } = require('../services/crawlService');
const { prepareCrawl } = require('../services/sourceSeed');

function arg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : undefined;
}

(async () => {
  const started = Date.now();
  try {
    await connectDB();
    await prepareCrawl(); // 인덱스 보장 + sources.js 설정 반영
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
