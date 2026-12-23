// F-01 수집 실행: 출처별 어댑터 -> 정규화 -> upsert -> sources 상태 갱신
const Notice = require('../models/Notice');
const Source = require('../models/Source');
const { normalizeNotice } = require('../crawler/normalize');
const computingHtml = require('../crawler/adapters/computingHtml');
const sogangJson = require('../crawler/adapters/sogangJson');

const ADAPTERS = { computingHtml, sogangJson };

let running = false; // 겹치는 실행 방지

async function crawlSource(source, { pages, log = console.log } = {}) {
  const adapter = ADAPTERS[source.type];
  if (!adapter) throw new Error(`지원하지 않는 어댑터: ${source.type}`);
  const cfg = source.config;
  const pageCount = pages || cfg.initialPages || 3;

  // 1) 목록 수집 (고정공지는 매 페이지 반복되므로 originId로 합친다)
  const rawById = new Map();
  for (let p = 1; p <= pageCount; p++) {
    const rows = await adapter.fetchListPage(cfg, p);
    log(`  [${source._id}] page ${p}: ${rows.length}행`);
    if (rows.length === 0) break; // 정상 응답의 빈 목록
    for (const r of rows) if (r.originId && !rawById.has(r.originId)) rawById.set(r.originId, r);
  }
  const raws = [...rawById.values()];

  // 2) 상세는 신규 공지(또는 본문이 아직 없는 공지)만 요청
  const existing = await Notice.find(
    { source: source._id, originId: { $in: raws.map((r) => r.originId) } },
    { originId: 1, searchableText: 1 }
  ).lean();
  const hasBody = new Set(existing.filter((e) => e.searchableText != null).map((e) => e.originId));
  const needDetail = raws.filter((r) => !hasBody.has(r.originId)).slice(0, cfg.maxDetailPerRun || 40);
  const bodyById = new Map();
  let detailErrors = 0;
  for (const r of needDetail) {
    try {
      bodyById.set(r.originId, await adapter.fetchDetailText(r.url, r, cfg));
    } catch (e) {
      detailErrors++;
      log(`  [${source._id}] 상세 실패 ${r.originId}: ${e.message}`);
    }
  }

  // 3) 정규화 + upsert
  const now = new Date();
  const ops = [];
  let invalid = 0;
  for (const r of raws) {
    const doc = normalizeNotice(source._id, r, {
      allowedHosts: cfg.allowedHosts,
      bodyText: bodyById.get(r.originId),
      now,
    });
    if (!doc) {
      invalid++;
      continue;
    }
    const update = { $set: doc };
    if (!('excerpt' in doc)) {
      // 상세를 못 받은 신규 공지: 다음 실행에서 다시 상세 요청(searchableText null)
      update.$setOnInsert = { excerpt: '', searchableText: null };
    }
    ops.push({
      updateOne: { filter: { source: doc.source, originId: doc.originId }, update, upsert: true },
    });
  }
  const result = ops.length ? await Notice.bulkWrite(ops, { ordered: false }) : null;

  return {
    listed: raws.length,
    inserted: result ? result.upsertedCount : 0,
    updated: result ? result.modifiedCount : 0,
    invalid,
    detailFetched: bodyById.size,
    detailErrors,
  };
}

async function runCrawl({ sourceIds, pages, log = console.log } = {}) {
  if (running) {
    log('이미 수집이 진행 중이라 이번 실행은 건너뜁니다.');
    return { skipped: true };
  }
  running = true;
  try {
    const filter = { enabled: true };
    if (sourceIds && sourceIds.length) filter._id = { $in: sourceIds };
    const sources = await Source.find(filter).lean();

    // 도메인이 다른 출처는 병렬, 같은 도메인은 crawler/http.js 큐가 순차·1초 간격을 보장
    const settled = await Promise.allSettled(
      sources.map(async (s) => {
        await Source.updateOne({ _id: s._id }, { $set: { lastAttemptAt: new Date() } });
        try {
          const stats = await crawlSource(s, { pages, log });
          const noticeCount = await Notice.countDocuments({ source: s._id });
          await Source.updateOne(
            { _id: s._id },
            { $set: { lastSuccessAt: new Date(), lastStatus: 'ok', lastError: null, noticeCount } }
          );
          return { source: s._id, ...stats, noticeCount };
        } catch (e) {
          await Source.updateOne(
            { _id: s._id },
            { $set: { lastStatus: 'error', lastError: String(e.message).slice(0, 300) } }
          );
          throw Object.assign(e, { sourceId: s._id });
        }
      })
    );

    return settled.map((r) =>
      r.status === 'fulfilled' ? { ok: true, ...r.value } : { ok: false, source: r.reason.sourceId, error: r.reason.message }
    );
  } finally {
    running = false;
  }
}

module.exports = { runCrawl, crawlSource };
