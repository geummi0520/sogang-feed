// GET /api/recommend?scope=all|subscribed  (F-10)
// 로그인 + 관심 키워드가 있으면 개인화 추천(최대 5개), 아니면 "최근 공지"로 대체(개인화라고 표시하지 않음).
const User = require('../models/User');
const Notice = require('../models/Notice');
const { HttpError } = require('../utils/httpError');
const { DAY_MS } = require('../utils/time');
const { loadSources } = require('../services/sourceCatalog');
const { toListItem } = require('../services/noticeQuery');
const { RECENT_DAYS, LIMIT, recommend } = require('../algorithms/recommend');

const MAX_CANDIDATES = 3000; // 30일치 공지(현재 수백 건)를 넉넉히 덮는 안전 상한

async function getRecommend(req, res) {
  const scope = req.query.scope ?? 'all';
  if (scope !== 'all' && scope !== 'subscribed') throw new HttpError(400, 'scope는 all 또는 subscribed입니다.');

  const userId = req.session?.userId;
  const user = userId ? await User.findById(userId).select('subscriptions keywords bookmarks.noticeId').lean() : null;
  if (scope === 'subscribed' && !user) throw new HttpError(401, '구독 게시판 추천은 로그인이 필요합니다.');

  const sources = await loadSources();
  const subscriptions = user?.subscriptions ?? [];
  let allowed = sources.readable;
  if (scope === 'subscribed') allowed = allowed.filter((s) => subscriptions.includes(s));

  const now = new Date();
  const base = { scope, ...(scope === 'subscribed' && { subscriptionsEmpty: subscriptions.length === 0 }) };
  const docs = await Notice.find(
    { source: { $in: allowed }, date: { $gte: new Date(now.getTime() - RECENT_DAYS * DAY_MS) } },
    { source: 1, title: 1, date: 1, url: 1, deadlineRaw: 1, tags: 1, searchableText: 1, excerpt: 1 }
  )
    .sort({ date: -1, _id: -1 })
    .limit(MAX_CANDIDATES)
    .lean();

  const bookmarked = new Set((user?.bookmarks ?? []).map((b) => String(b.noticeId)));
  const keywords = user?.keywords ?? [];
  const toItem = (doc) => toListItem(doc, { sourceNames: sources.names, now, bookmarkedIds: user ? bookmarked : null });

  // 개인화: 키워드(내용 신호)가 있을 때만
  if (user && keywords.length) {
    const candidates = docs.map((d) => ({ id: String(d._id), title: d.title, body: d.searchableText ?? d.excerpt, date: d.date, source: d.source, doc: d }));
    const top = recommend(candidates, { keywords, subscriptions, bookmarkedIds: bookmarked, now });
    if (top.length) {
      return res.json({
        ...base,
        mode: 'personalized',
        items: top.map((r) => ({ ...toItem(r.notice.doc), noticeId: r.notice.id, score: r.score, reasons: r.reasons, breakdown: r.breakdown })),
      });
    }
  }

  // 대체: 최근 공지(북마크 제외). 로그인 사용자는 구독 게시판 공지를 앞에.
  const pool = docs.filter((d) => !bookmarked.has(String(d._id)));
  if (user) {
    const subs = new Set(subscriptions);
    pool.sort((a, b) => Number(subs.has(b.source)) - Number(subs.has(a.source))); // 안정 정렬 → 같은 그룹 안은 최신순 유지
  }
  res.json({
    ...base,
    mode: 'recent',
    // 왜 대체 목록인지: 구독 없음(scope=subscribed) / 신호 없음(로그인 안 함·키워드 없음) / 키워드와 일치하는 공지 없음
    fallbackReason: base.subscriptionsEmpty ? 'no-subscriptions' : user && keywords.length ? 'no-match' : 'no-signal',
    items: pool.slice(0, LIMIT).map((d) => ({ ...toItem(d), noticeId: String(d._id), score: null, reasons: [], breakdown: null })),
  });
}

module.exports = { getRecommend };
