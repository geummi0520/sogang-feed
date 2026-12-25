// npm run seed:demo -- --password=<비밀번호> [--username=demo2026]   (또는 .env의 DEMO_PASSWORD)
// 비밀번호는 저장소에 남기지 않도록 실행할 때 받는다.
// 시연용 계정을 만들거나 초기화한다. 리마인더(F-08)가 바로 보이도록 "사용자 북마크의 저장·열람 시각"만 과거로 둔다.
// 공지 데이터(날짜 등)는 바꾸지 않는다(spec 13장: 실제 공지 날짜를 변조하지 않음).
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Notice = require('../models/Notice');
const { loadSources } = require('../services/sourceCatalog');
const { USERNAME_RE, readCredentials } = require('../services/authValidation');

const DAY_MS = 24 * 60 * 60 * 1000;
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

(async () => {
  const username = (arg('username') || process.env.DEMO_USERNAME || 'demo2026').toLowerCase();
  const password = arg('password') || process.env.DEMO_PASSWORD;
  if (!password) throw new Error('비밀번호를 --password=... 또는 DEMO_PASSWORD로 지정하세요(8자 이상).');
  if (!USERNAME_RE.test(username)) throw new Error('아이디는 영문 소문자·숫자 4~20자입니다.');
  readCredentials({ username, password }, { strict: true }); // 가입과 같은 비밀번호 규칙

  await connectDB();
  try {
    const sources = await loadSources();
    // 최근 공지 중 서로 다른 게시판에서 고른다(마감 표기가 있는 공지를 앞에)
    const recent = await Notice.find({ source: { $in: sources.readable } }, { source: 1, title: 1, deadlineRaw: 1 })
      .sort({ date: -1, _id: -1 })
      .limit(200)
      .lean();
    const picked = [];
    const used = new Set();
    for (const n of [...recent.filter((n) => n.deadlineRaw), ...recent]) {
      if (picked.length >= 5) break;
      if (used.has(n.source) || picked.includes(n)) continue;
      used.add(n.source);
      picked.push(n);
    }
    if (picked.length < 5) throw new Error('공지가 부족합니다. 먼저 npm run crawl을 실행하세요.');

    const now = Date.now();
    const ago = (days, hours = 0) => new Date(now - days * DAY_MS - hours * 3600000);
    // 리마인더 대상 3개(북마크한 지 4일), 열람 후 5일 지난 1개(마지막 확인 후 5일), 방금 열어 본 1개(대상 아님)
    const plan = [
      { savedAt: ago(4, 2), lastViewedAt: null },
      { savedAt: ago(4, 1), lastViewedAt: null },
      { savedAt: ago(4), lastViewedAt: null },
      { savedAt: ago(9), lastViewedAt: ago(5) },
      { savedAt: ago(6), lastViewedAt: ago(0, 1) },
    ];
    const bookmarks = picked.map((n, i) => ({ noticeId: n._id, ...plan[i], dismissedAt: null }));

    const passwordHash = await bcrypt.hash(password, 10);
    await User.updateOne(
      { username },
      {
        $set: { passwordHash, subscriptions: sources.list.map((s) => s._id), keywords: ['장학', '인턴'], bookmarks },
        $setOnInsert: { username, createdAt: new Date() },
      },
      { upsert: true }
    );

    console.log(`시연 계정 준비 완료: ${username}`);
    picked.forEach((n, i) => {
      const note = i < 3 ? '리마인더(북마크한 지 4일)' : i === 3 ? '리마인더(마지막 확인 후 5일)' : '대상 아님(방금 열람)';
      console.log(`  - [${note}] ${n.title.slice(0, 40)}`);
    });
    console.log('리마인더는 최대 3개라 오래된 순 3개가 보입니다.');
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})().catch((e) => {
  console.error('seed:demo 실패:', e.message);
  process.exitCode = 1;
});
