// 프로젝트 루트의 .env를 읽는다. (server/ 에서 실행해도 루트 .env 사용)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

module.exports = {
  MONGODB_URI: process.env.MONGODB_URI || '',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  PORT: Number(process.env.PORT) || 3000,
  // 정기 수집: 비어 있으면 끔. 예) "0 */3 * * *" = 3시간마다(KST)
  CRAWL_CRON: (process.env.CRAWL_CRON || '').trim(),
  // 마지막 수집 시도가 이 시간보다 오래되면 따라잡기 수집(기본 3, cron 주기와 맞춤)
  CRAWL_INTERVAL_HOURS: Number(process.env.CRAWL_INTERVAL_HOURS) || 3,
  // 1이면 서버 시작 직후 한 번 수집(배포 확인용)
  CRAWL_ON_START: process.env.CRAWL_ON_START === '1',
  // 정기 수집 페이지 수(spec 2.4: 최신 1~2페이지)
  CRAWL_PAGES: Number(process.env.CRAWL_PAGES) || 2,
};
