// 프로젝트 루트의 .env를 읽는다. (server/ 에서 실행해도 루트 .env 사용)
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

module.exports = {
  MONGODB_URI: process.env.MONGODB_URI || '',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  PORT: Number(process.env.PORT) || 3000,
};
