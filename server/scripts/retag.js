// npm run retag: 원본 사이트에 요청하지 않고 DB에 저장된 제목으로 tags, deadlineRaw, deadline을 다시 계산한다.
// (태그 사전이나 마감 정규식을 바꾼 뒤, 최신 페이지 밖의 옛 공지까지 반영할 때 사용)
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Notice = require('../models/Notice');
const { makeTags } = require('../algorithms/tagger');
const { extractDeadline, parseDeadline } = require('../crawler/normalize');

(async () => {
  try {
    await connectDB();
    const docs = await Notice.find({}, { title: 1, date: 1, tags: 1, deadlineRaw: 1, deadline: 1 }).lean();
    const ops = [];
    for (const d of docs) {
      const tags = makeTags(d.title); // 제목 기준(normalize.js와 동일)
      const deadlineRaw = extractDeadline(d.title);
      const deadline = parseDeadline(deadlineRaw, d.date);
      const same = (a, b) => (a ? a.getTime() : null) === (b ? new Date(b).getTime() : null);
      if (JSON.stringify(tags) !== JSON.stringify(d.tags) || deadlineRaw !== d.deadlineRaw || !same(deadline, d.deadline)) {
        ops.push({ updateOne: { filter: { _id: d._id }, update: { $set: { tags, deadlineRaw, deadline } } } });
      }
    }
    if (ops.length) await Notice.bulkWrite(ops, { ordered: false });
    console.log(`전체 ${docs.length}건 중 ${ops.length}건 갱신`);
  } catch (e) {
    console.error('retag 실패:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
