// npm run refetch-bodies: 예전 저장 상한(3000자)에 걸려 잘린 본문만 상세를 다시 받아 채운다.
// 상세 화면에 본문 전체를 보여주기로 한 뒤(12/26) 한 번 실행. 같은 도메인 요청 사이 1초 간격은 crawler/http.js가 지킨다.
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Notice = require('../models/Notice');
const Source = require('../models/Source');
const { bodyFields } = require('../crawler/normalize');
const computingHtml = require('../crawler/adapters/computingHtml');
const sogangJson = require('../crawler/adapters/sogangJson');

const ADAPTERS = { computingHtml, sogangJson };
const OLD_MAX = 3000;

(async () => {
  try {
    await connectDB();
    const sources = new Map((await Source.find({}).lean()).map((s) => [s._id, s]));
    const docs = await Notice.find(
      { $expr: { $gte: [{ $strLenCP: { $ifNull: ['$searchableText', ''] } }, OLD_MAX] } },
      { source: 1, originId: 1, url: 1, title: 1, searchableText: 1 }
    ).lean();
    console.log(`잘린 본문 ${docs.length}건`);
    let updated = 0;
    for (const d of docs) {
      const src = sources.get(d.source);
      const adapter = src && ADAPTERS[src.type];
      if (!adapter) {
        console.log(`  건너뜀(어댑터 없음) ${d.source} ${d.originId}`);
        continue;
      }
      try {
        const text = await adapter.fetchDetailText(d.url, { originId: d.originId, url: d.url }, src.config);
        const fields = bodyFields(text);
        await Notice.updateOne({ _id: d._id }, { $set: fields });
        updated++;
        console.log(`  ${d.searchableText.length} → ${fields.searchableText.length}자 | ${d.title.slice(0, 40)}`);
      } catch (e) {
        console.log(`  실패 ${d.source} ${d.originId}: ${e.message}`);
      }
    }
    console.log(`${updated}건 갱신`);
  } catch (e) {
    console.error('refetch-bodies 실패:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
