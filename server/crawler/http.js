// 도메인별로 요청을 순차 실행하고, 같은 도메인 요청 사이 최소 간격(기본 1초)을 둔다.
const axios = require('axios');
const fs = require('fs');
const https = require('https');
const path = require('path');
const tls = require('tls');

// www.sogang.ac.kr 서버는 중간 인증서를 보내지 않는다(2026-12-23 openssl로 확인, 사이트 인증서 1장만 전송).
// 브라우저·curl(macOS)은 스스로 채우지만 Node는 실패하므로, 인증서에 적힌 공식 주소
// (http://crt.sectigo.com/SectigoPublicServerAuthenticationCAOVR36.crt)에서 받은 중간 인증서를
// Node 기본 루트 인증서에 '추가'한다. 인증서 검증은 끄지 않는다(신뢰된 루트까지 체인 확인).
const EXTRA_CA = fs.readFileSync(path.join(__dirname, 'certs', 'sectigo-ov-r36.pem'), 'utf8');
const httpsAgent = new https.Agent({ ca: [...tls.rootCertificates, EXTRA_CA], keepAlive: true });

const MIN_INTERVAL_MS = 1000;
const lastRequestAt = new Map(); // host -> timestamp
const queues = new Map(); // host -> Promise (순차 실행용)

const client = axios.create({
  timeout: 15000,
  headers: {
    'User-Agent': 'SogangFeedBot/0.1 (student course project; non-commercial)',
    'Accept-Language': 'ko-KR,ko;q=0.9',
  },
  maxRedirects: 3,
  httpsAgent,
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function get(url, options = {}) {
  const host = new URL(url).host;
  const prev = queues.get(host) || Promise.resolve();
  const run = prev
    .catch(() => {})
    .then(async () => {
      const wait = (lastRequestAt.get(host) || 0) + MIN_INTERVAL_MS - Date.now();
      if (wait > 0) await sleep(wait);
      try {
        return await client.get(url, options);
      } finally {
        lastRequestAt.set(host, Date.now());
      }
    });
  queues.set(host, run);
  return run;
}

module.exports = { get };
