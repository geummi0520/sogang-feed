// 서버 시작: DB 연결 후 listen. (수집은 하지 않는다 — npm run crawl 또는 스케줄러로 별도 실행)
const { PORT } = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

(async () => {
  try {
    await connectDB();
  } catch (e) {
    console.error('DB 연결 실패:', e.message);
    process.exit(1);
  }
  createApp().listen(PORT, () => console.log(`서강피드 서버: http://localhost:${PORT}`));
})();
