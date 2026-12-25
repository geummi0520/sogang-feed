// 서버 시작: DB 연결 후 listen. 수집은 CRAWL_CRON/CRAWL_ON_START를 설정했을 때만 스케줄러가 한다.
const { PORT, CRAWL_CRON, CRAWL_ON_START, CRAWL_PAGES, CRAWL_INTERVAL_HOURS } = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { startScheduler } = require('./crawler/scheduler');

(async () => {
  try {
    await connectDB();
  } catch (e) {
    console.error('DB 연결 실패:', e.message);
    process.exit(1);
  }
  createApp().listen(PORT, () => {
    console.log(`서강피드 서버: http://localhost:${PORT}`);
    startScheduler({ cronExpr: CRAWL_CRON, onStart: CRAWL_ON_START, pages: CRAWL_PAGES, intervalHours: CRAWL_INTERVAL_HOURS });
  });
})();
