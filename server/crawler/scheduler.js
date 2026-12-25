// 정기 수집(spec 2.4). CRAWL_CRON이 있을 때만 켠다. 크롤러 실행은 공개 API로 노출하지 않는다.
//  1) cron: 정해진 시각(기본 3시간마다 정각, KST)에 수집
//  2) 따라잡기: 서버 시작 30초 뒤와 10분마다 "마지막 수집 시도가 CRAWL_INTERVAL_HOURS보다 오래됐는지" 확인해
//     오래됐을 때만 수집. Render 재배포·재시작·휴면으로 cron 예약이 사라져도 수집이 멈추지 않게 한다.
//     기록이 최신이면 시작할 때 수집하지 않는다(서버 시작 시 무조건 수집하지 않음).
// CRAWL_ON_START=1 이면 서버 시작 직후 기록과 상관없이 한 번 수집(배포 환경 확인용).
const cron = require('node-cron');
const Source = require('../models/Source');
const { runCrawl } = require('../services/crawlService');
const { prepareCrawl } = require('../services/sourceSeed');

const CHECK_EVERY_MS = 10 * 60 * 1000;
const FIRST_CHECK_MS = 30 * 1000;
const HOUR_MS = 60 * 60 * 1000;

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

// 활성 출처 중 가장 최근 수집 시도 시각(없으면 null)
async function lastAttemptAt() {
  const s = await Source.findOne({ enabled: true, lastAttemptAt: { $ne: null } }).sort({ lastAttemptAt: -1 }).select('lastAttemptAt').lean();
  return s?.lastAttemptAt ?? null;
}

// 마지막 시도가 interval보다 오래됐으면 수집
async function catchUp(intervalMs, pages, now = Date.now()) {
  try {
    const last = await lastAttemptAt();
    const age = last ? now - last.getTime() : Infinity;
    if (age < intervalMs) return false;
    const ago = last ? `${(age / HOUR_MS).toFixed(1)}시간 전` : '기록 없음';
    await crawlOnce(`따라잡기: 마지막 시도 ${ago}`, pages);
    return true;
  } catch (e) {
    console.error('[scheduler] 따라잡기 확인 오류:', e.message);
    return false;
  }
}

function startScheduler({ cronExpr, onStart, pages, intervalHours = 3 }) {
  if (cronExpr) {
    if (!cron.validate(cronExpr)) {
      console.error(`[scheduler] CRAWL_CRON 형식 오류: "${cronExpr}" — 정기 수집 꺼짐`);
    } else {
      cron.schedule(cronExpr, () => crawlOnce('cron', pages), { timezone: 'Asia/Seoul', noOverlap: true });
      const intervalMs = intervalHours * HOUR_MS;
      setTimeout(() => catchUp(intervalMs, pages), FIRST_CHECK_MS);
      setInterval(() => catchUp(intervalMs, pages), CHECK_EVERY_MS);
      console.log(`[scheduler] 정기 수집 켜짐: "${cronExpr}" (Asia/Seoul) + ${intervalHours}시간 넘게 밀리면 따라잡기(10분마다 확인)`);
    }
  } else {
    // 기본값: 꺼짐. 학교 사이트가 해외 IP를 막아 배포 서버(Render)에서는 수집하지 않고, 노트북에서 npm run crawl로 수집한다.
    console.log('[scheduler] 정기 수집 꺼짐(CRAWL_CRON 없음) — 수집은 로컬에서 npm run crawl');
  }
  if (onStart) crawlOnce('start', pages);
}

module.exports = { startScheduler, crawlOnce, catchUp };
