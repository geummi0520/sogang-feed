// GET /api/me — 내 기본 정보(비밀번호 해시·세션 정보는 넣지 않는다)
// PUT /api/me/subscriptions — 구독 게시판 변경(F-04)
// PUT /api/me/keywords — 관심 키워드 변경(F-09)
const User = require('../models/User');
const { HttpError } = require('../utils/httpError');
const { loadSources } = require('../services/sourceCatalog');

const MAX_SOURCES = 50;
const MAX_KEYWORDS = 10;
const KEYWORD_MAX_LEN = 30;

function getMe(req, res) {
  const u = req.user;
  res.json({
    username: u.username,
    subscriptions: u.subscriptions,
    keywords: u.keywords,
    bookmarkCount: u.bookmarks.length,
    createdAt: u.createdAt,
  });
}

// 검증된 활성 source ID만, 중복 제거, 빈 배열 허용
async function putSubscriptions(req, res) {
  const list = req.body?.sources;
  if (!Array.isArray(list) || list.length > MAX_SOURCES || !list.every((s) => typeof s === 'string')) {
    throw new HttpError(400, 'sources는 게시판 ID 문자열 배열이어야 합니다.');
  }
  const { known } = await loadSources(); // 활성 출처만
  const unique = [...new Set(list.map((s) => s.trim()))];
  const unknown = unique.filter((s) => !known.has(s));
  if (unknown.length) throw new HttpError(400, `알 수 없는 게시판입니다: ${unknown.slice(0, 3).join(', ').slice(0, 60)}`);

  await User.updateOne({ _id: req.user._id }, { $set: { subscriptions: unique } });
  res.json({ subscriptions: unique });
}

// PUT /api/me/keywords — 관심 키워드(F-09): 최대 10개, 1~30자, 앞뒤·연속 공백 정리, 영문 소문자, 중복 제거
function normalizeKeyword(k) {
  return k.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

async function putKeywords(req, res) {
  const list = req.body?.keywords;
  if (!Array.isArray(list) || list.length > 50 || !list.every((k) => typeof k === 'string')) {
    throw new HttpError(400, 'keywords는 문자열 배열이어야 합니다.');
  }
  const unique = [...new Set(list.map(normalizeKeyword).filter(Boolean))];
  const tooLong = unique.find((k) => [...k].length > KEYWORD_MAX_LEN);
  if (tooLong) throw new HttpError(400, `키워드는 ${KEYWORD_MAX_LEN}자 이하로 입력해 주세요.`);
  if (unique.length > MAX_KEYWORDS) throw new HttpError(400, `관심 키워드는 최대 ${MAX_KEYWORDS}개까지 등록할 수 있어요.`);

  await User.updateOne({ _id: req.user._id }, { $set: { keywords: unique } });
  res.json({ keywords: unique });
}

module.exports = { getMe, putSubscriptions, putKeywords, normalizeKeyword };
