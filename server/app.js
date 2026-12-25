// Express 앱 구성 (listen은 index.js에서). 테스트에서 재사용할 수 있게 분리.
const express = require('express');
const path = require('path');
const fs = require('fs');
const apiRouter = require('./routes/api');
const { apiNotFound, errorHandler } = require('./middleware/errorHandler');
const { sameOrigin } = require('./middleware/sameOrigin');
const { createSession } = require('./middleware/session');

// withSession: DB 연결 후 세션 저장소(connect-mongo)를 붙인다. 단위 테스트에서는 끌 수 있다.
function createApp({ withSession = true } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render 프록시 뒤: HTTPS 판단(Secure 쿠키)·요청 IP(요청 제한)
  app.set('query parser', 'simple'); // ?a[b]=1 같은 객체 쿼리를 만들지 않는다
  app.use(express.json({ limit: '20kb' }));

  app.use('/api', sameOrigin);
  if (withSession) app.use('/api', createSession());
  app.use('/api', apiRouter);
  app.use('/api', apiNotFound);

  // 배포 시 React 빌드 파일을 같은 출처로 제공 (client/dist가 있을 때만)
  const dist = path.join(__dirname, '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
