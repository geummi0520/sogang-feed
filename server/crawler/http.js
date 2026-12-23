// 도메인별로 요청을 순차 실행하고, 같은 도메인 요청 사이 최소 간격(기본 1초)을 둔다.
const axios = require('axios');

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
