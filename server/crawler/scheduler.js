// 정기 수집(spec 2.4): CRAWL_CRON이 있을 때만 켠다. 크롤러 실행은 공개 API로 노출하지 않는다.
// CRAWL_ON_START=1 이면 서버 시작 직후 한 번 수집(배포 환경 수집 확인용).
const cron = require('node-cron');
const { runCrawl } = require('../services/crawlService');
const { prepareCrawl } = require('../services/sourceSeed');

async function crawlOnce(reason, pages) {
  const started = Date.now();
  console.log(`[scheduler] 수집 시작 (${reason}, pages=${pages})`);
  try {
    await prepareCrawl();
    const results = await runCrawl({ pages });
    if (!Array.isArray(results)) {
      console.log('[scheduler] 이전 수집이 진행 중이라 건너뜀');
      return;
    }
    for (const r of results) console.log('[scheduler]', JSON.stringify(r));
    const failed = results.filter((r) => !r.ok).length;
    console.log(`[scheduler] 수집 끝: 실패 ${failed}/${results.length}, ${((Date.now() - started) / 1000).toFixed(1)}s`);
  } catch (e) {
    console.error('[scheduler] 수집 오류:', e.message);
  }
}

function startScheduler({ cronExpr, onStart, pages }) {
  if (cronExpr) {
    if (!cron.validate(cronExpr)) {
      console.error(`[scheduler] CRAWL_CRON 형식 오류: "${cronExpr}" — 정기 수집 꺼짐`);
    } else {
      cron.schedule(cronExpr, () => crawlOnce('cron', pages), { timezone: 'Asia/Seoul', noOverlap: true });
      console.log(`[scheduler] 정기 수집 켜짐: "${cronExpr}" (Asia/Seoul)`);
    }
  }
  if (onStart) crawlOnce('start', pages);
}

module.exports = { startScheduler, crawlOnce };
