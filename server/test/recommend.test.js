// F-10 추천 점수: 입력을 바꾸면 결과(순위·이유·점수)가 달라지는지 확인 (DB 없이 실행)
const test = require('node:test');
const assert = require('node:assert');
const { recommend, scoreNotice, keywordScore, recencyScore, jaccard, bookmarkScore, relatedWords } = require('../algorithms/recommend');

const NOW = new Date('2026-12-25T03:00:00Z');
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000);
const NOTICES = [
  { id: 'a1', title: '2027-1학기 교내장학금 신청 안내', body: '', date: daysAgo(10), source: 'scholarship' },
  { id: 'a2', title: '[채용] 웹 개발 인턴 모집', body: '', date: daysAgo(3), source: 'computing-career' },
  { id: 'a3', title: '겨울 계절학기 수강 안내', body: '근로장학생도 신청할 수 있습니다', date: daysAgo(1), source: 'academic' },
  { id: 'a4', title: 'AI 해커톤 참가팀 모집', body: '인턴십 연계 혜택', date: daysAgo(0), source: 'computing-external' },
];
const ids = (r) => r.map((x) => x.notice.id);

test("키워드를 '장학'에서 '인턴'으로 바꾸면 추천 순위와 이유가 바뀐다", () => {
  const ctx = { subscriptions: [], now: NOW };
  const scholar = recommend(NOTICES, { ...ctx, keywords: ['장학'] });
  const intern = recommend(NOTICES, { ...ctx, keywords: ['인턴'] });
  assert.deepStrictEqual(ids(scholar), ['a1', 'a3']); // 제목 일치(1) > 본문 일치(0.4)
  assert.deepStrictEqual(ids(intern), ['a2', 'a4']);
  assert.deepStrictEqual(scholar[0].reasons, ["제목에 관심 키워드 '장학' 포함"]);
  assert.deepStrictEqual(scholar[1].reasons, ["본문에 관심 키워드 '장학' 포함"]);
  assert.deepStrictEqual(intern[0].reasons, ["제목에 관심 키워드 '인턴' 포함"]);
});

test('K = min(1, 키워드별 점수 합): 제목 1, 본문만 0.4, 키워드가 많아도 1을 넘지 않음', () => {
  assert.strictEqual(keywordScore(NOTICES[3], ['인턴']).score, 0.4);
  assert.strictEqual(keywordScore(NOTICES[3], ['인턴', '해커톤']).score, 1); // 0.4 + 1 → 1
  assert.strictEqual(keywordScore(NOTICES[2], ['인턴']).score, 0);
  // 키워드를 여러 개 등록해도 일치한 공지의 점수가 낮아지지 않음(개수로 나누지 않음)
  const one = scoreNotice(NOTICES[0], { keywords: ['장학'], now: NOW }).score;
  const many = scoreNotice(NOTICES[0], { keywords: ['장학', '인턴', '해커톤', '특강'], now: NOW }).score;
  assert.strictEqual(one, many);
});

test('R: 30일 선형 감소, 미래 날짜는 1, 30일 넘으면 0', () => {
  assert.strictEqual(recencyScore(daysAgo(0), NOW), 1);
  assert.strictEqual(recencyScore(daysAgo(15), NOW), 0.5);
  assert.strictEqual(recencyScore(daysAgo(45), NOW), 0);
  assert.strictEqual(recencyScore(new Date(NOW.getTime() + 86400000), NOW), 1);
});

test('빠진 요소는 가중치에서 빼고 남은 합으로 정규화(점수 0~1)', () => {
  // 키워드 있음: (0.6·1 + 0.15·R + 0.05·0) / 0.8
  const withK = scoreNotice(NOTICES[0], { keywords: ['장학'], now: NOW });
  const R = recencyScore(NOTICES[0].date, NOW);
  assert.ok(Math.abs(withK.score - (0.6 + 0.15 * R) / 0.8) < 1e-9);
  // 키워드 없음: K 제외 → (0.15·R + 0.05·C) / 0.2, breakdown.keyword는 null(0점과 구분)
  const noK = scoreNotice(NOTICES[0], { keywords: [], subscriptions: ['scholarship'], now: NOW });
  assert.strictEqual(noK.breakdown.keyword, null);
  assert.ok(Math.abs(noK.score - (0.15 * R + 0.05) / 0.2) < 1e-9);
  assert.ok(withK.score <= 1 && noK.score <= 1);
});

test('구독(C)을 바꾸면 같은 키워드 점수끼리 순위가 바뀐다', () => {
  const twins = [
    { id: 'b1', title: '장학 안내 A', body: '', date: daysAgo(2), source: 'scholarship' },
    { id: 'b2', title: '장학 안내 B', body: '', date: daysAgo(2), source: 'computing' },
  ];
  assert.deepStrictEqual(ids(recommend(twins, { keywords: ['장학'], subscriptions: ['computing'], now: NOW })), ['b2', 'b1']);
  const r = recommend(twins, { keywords: ['장학'], subscriptions: ['scholarship'], now: NOW });
  assert.deepStrictEqual(ids(r), ['b1', 'b2']);
  assert.ok(r[0].reasons.includes('구독 중인 게시판의 공지'));
  assert.strictEqual(r[0].breakdown.subscription, 1);
});

test('북마크한 공지 제외, 내용 신호 없는 후보 제외, 키워드·북마크 태그 없으면 개인화 결과 없음, 최대 5개', () => {
  assert.deepStrictEqual(ids(recommend(NOTICES, { keywords: ['장학'], bookmarkedIds: new Set(['a1']), now: NOW })), ['a3']);
  assert.deepStrictEqual(recommend(NOTICES, { keywords: ['없는단어'], now: NOW }), []);
  assert.deepStrictEqual(recommend(NOTICES, { keywords: [], subscriptions: ['scholarship'], now: NOW }), []);
  const many = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, title: `장학 ${i}`, body: '', date: daysAgo(i), source: 'x' }));
  assert.deepStrictEqual(ids(recommend(many, { keywords: ['장학'], now: NOW })), ['c0', 'c1', 'c2', 'c3', 'c4']);
});

test('점수가 같으면 게시일↓, 같은 날이면 ID↓', () => {
  const same = [
    { id: 'd1', title: '장학', body: '', date: daysAgo(1), source: 'x' },
    { id: 'd3', title: '장학', body: '', date: daysAgo(1), source: 'x' },
    { id: 'd2', title: '장학', body: '', date: daysAgo(1), source: 'x' },
  ];
  assert.deepStrictEqual(ids(recommend(same, { keywords: ['장학'], now: NOW })), ['d3', 'd2', 'd1']);
});

// ---- B: 북마크 태그 Jaccard 유사도 ----
const TAGGED = [
  { id: 't1', title: '채용설명회 안내', body: '', tags: ['취업', '행사'], date: daysAgo(2), source: 'computing-career' },
  { id: 't2', title: '교내 장학생 선발', body: '', tags: ['장학'], date: daysAgo(2), source: 'scholarship' },
  { id: 't3', title: '신입사원 채용', body: '', tags: ['취업'], date: daysAgo(2), source: 'event' },
  { id: 't4', title: 'GPU 계정 신청', body: '', tags: [], date: daysAgo(0), source: 'computing-career' },
];

test('Jaccard: |A∩B|/|A∪B|, 교집합이 없으면 0, 여러 북마크 중 최댓값', () => {
  assert.strictEqual(jaccard(['취업', '행사'], ['취업']), 0.5);
  assert.strictEqual(jaccard(['취업'], ['취업']), 1);
  assert.strictEqual(jaccard(['장학'], ['취업']), 0);
  assert.strictEqual(jaccard([], ['취업']), 0);
  assert.deepStrictEqual(bookmarkScore(['취업', '행사'], [['장학'], ['취업'], ['취업', '행사', '학사']]), { score: 2 / 3, shared: ['취업', '행사'] });
});

test('북마크를 바꾸면(키워드 없이도) 추천 순위와 이유가 바뀐다', () => {
  const job = recommend(TAGGED, { bookmarkTagSets: [['취업']], now: NOW });
  const scholar = recommend(TAGGED, { bookmarkTagSets: [['장학']], now: NOW });
  assert.deepStrictEqual(ids(job), ['t3', 't1']); // 1.0 > 0.5, 태그 없는 t4·장학 t2는 제외
  assert.deepStrictEqual(job[0].reasons, ["북마크와 '취업' 태그 일치"]);
  assert.deepStrictEqual(ids(scholar), ['t2']);
  assert.strictEqual(job[1].breakdown.bookmark, 0.5);
});

test('같은 게시판이라는 이유만으로는 B 점수가 없다(태그만 비교)', () => {
  // t4는 북마크와 같은 게시판(computing-career)이지만 태그가 없어 B=0 → 후보에서 제외
  const r = recommend(TAGGED, { bookmarkTagSets: [['취업', '행사']], now: NOW });
  assert.ok(!ids(r).includes('t4'));
  assert.strictEqual(scoreNotice(TAGGED[3], { bookmarkTagSets: [['취업']], now: NOW }).breakdown.bookmark, 0);
});

test('비교할 북마크 태그가 없으면 B를 빼고 정규화, 있으면 0.6K+0.2B+0.15R+0.05C 전체로', () => {
  const n = TAGGED[0];
  const R = recencyScore(n.date, NOW);
  const noB = scoreNotice(n, { keywords: ['채용'], bookmarkTagSets: [[]], now: NOW }); // 태그가 빈 북마크만 있음
  assert.strictEqual(noB.breakdown.bookmark, null);
  assert.ok(Math.abs(noB.score - (0.6 + 0.15 * R) / 0.8) < 1e-9);
  const all = scoreNotice(n, { keywords: ['채용'], bookmarkTagSets: [['취업']], subscriptions: ['computing-career'], now: NOW });
  assert.ok(Math.abs(all.score - (0.6 * 1 + 0.2 * 0.5 + 0.15 * R + 0.05 * 1)) < 1e-9);
  assert.deepStrictEqual(all.reasons, ["제목에 관심 키워드 '채용' 포함", "북마크와 '취업' 태그 일치", '구독 중인 게시판의 공지']);
});

test('키워드와 북마크 신호가 함께 있으면 둘 다 반영된다', () => {
  // 키워드 '장학'만이면 t2만, 북마크 '취업'을 더하면 t3·t1도 후보가 되고 t2가 여전히 1위(K=1)
  const r = recommend(TAGGED, { keywords: ['장학'], bookmarkTagSets: [['취업']], now: NOW });
  assert.deepStrictEqual(ids(r), ['t2', 't3', 't1']);
});

// ---- K 관련어 확장(F-13 태그 사전) ----
const n = (title, body = '') => ({ id: 'r', title, body, tags: [], date: daysAgo(1), source: 'x' });

test('관련어: 키워드가 태그 사전 단어면 같은 태그의 다른 단어, 사전에 없으면 없음', () => {
  assert.ok(relatedWords('취업').includes('인턴'));
  assert.ok(relatedWords('인턴').includes('채용') && !relatedWords('인턴').includes('인턴'));
  assert.ok(relatedWords('장학').includes('장학금'));
  assert.deepStrictEqual(relatedWords('gpu'), []);
});

test('점수: 제목 직접 1, 제목 강한 관련어 0.6, 본문 직접 0.4, 본문 강한 관련어 0.2, 없음 0', () => {
  assert.strictEqual(keywordScore(n('취업 박람회'), ['취업']).score, 1);
  assert.strictEqual(keywordScore(n('웹 개발 인턴 모집'), ['취업']).score, 0.6);
  assert.strictEqual(keywordScore(n('안내', '취업 지원'), ['취업']).score, 0.4);
  assert.strictEqual(keywordScore(n('안내', '인턴십 연계'), ['취업']).score, 0.2);
  assert.strictEqual(keywordScore(n('GPU 계정 신청'), ['취업']).score, 0);
  // 키워드마다 가장 높은 경우 하나만: 제목 관련어(0.6)가 있으면 본문 직접(0.4)은 더하지 않음
  assert.strictEqual(keywordScore(n('인턴 모집', '취업 지원'), ['취업']).score, 0.6);
  // 여러 키워드 합은 1로 제한
  assert.strictEqual(keywordScore(n('인턴 모집', '근로학생 모집'), ['취업', '장학']).score, 0.6); // 0.6 + 본문 약한 관련어 0
  assert.strictEqual(keywordScore(n('인턴 모집', '장학금'), ['취업', '장학']).score, 1); // 0.6 + 본문 직접 0.4
  assert.strictEqual(keywordScore(n('인턴 장학생 모집'), ['취업', '장학']).score, 1);
});

test('keywordScore는 저장 경로를 거치지 않은 키워드도 대소문자·유니코드를 정규화', () => {
  assert.strictEqual(keywordScore(n('GPU 계정 신청'), ['GPU']).score, 1);
  assert.strictEqual(keywordScore(n('장학금 신청'), ['장학']).score, 1);
  assert.strictEqual(keywordScore(n('장학금 신청'), ['  장학  ']).score, 1);
  assert.strictEqual(keywordScore(n('장학금 신청'), ['  ']).score, 0);
});

test("추천 이유: \"'취업' 관련 키워드 '인턴' 포함\", 관련어만 일치해도 개인화 후보", () => {
  const r = recommend([{ ...n('[채용] 웹 개발 인턴 모집'), id: 'j1' }, { ...n('겨울 계절학기 안내'), id: 'j2' }], { keywords: ['취업'], now: NOW });
  assert.deepStrictEqual(r.map((x) => x.notice.id), ['j1']);
  assert.ok(["'취업' 관련 키워드 '채용' 포함", "'취업' 관련 키워드 '인턴' 포함"].includes(r[0].reasons[0]));
  assert.strictEqual(r[0].breakdown.keyword, 0.6);
  const body = scoreNotice(n('안내', '인턴십 연계'), { keywords: ['취업'], now: NOW });
  assert.deepStrictEqual(body.reasons, ["본문에 '취업' 관련 키워드 '인턴' 포함"]);
});

test('관련어 확장으로 직접 일치가 관련어 일치보다 앞선다', () => {
  const list = [
    { ...n('신입사원 채용 안내'), id: 'k1' }, // 관련어 0.6
    { ...n('취업 특강'), id: 'k2' }, // 직접 1
  ];
  assert.deepStrictEqual(recommend(list, { keywords: ['취업'], now: NOW }).map((x) => x.notice.id), ['k2', 'k1']);
});

// ---- 관련어 강약·제외·영어 단어 경계 ----
const ks = (title, kw, body = '') => keywordScore(n(title, body), kw).score;

test('검토 사례 11개', () => {
  assert.strictEqual(ks('웹 개발 인턴 모집', ['취업']), 0.6);
  assert.strictEqual(ks('신입사원 채용 안내', ['취업']), 0.6);
  assert.strictEqual(ks('청년 AI 교육생 모집', ['취업']), 0.3);
  assert.strictEqual(ks('빅데이터 양성과정 모집', ['취업']), 0.3);
  assert.strictEqual(ks('채용연계형 양성과정', ['취업']), 0.6);
  assert.strictEqual(ks('등록금 납부 안내', ['등록금']), 1);
  assert.strictEqual(ks('수강신청 안내', ['등록금']), 0);
  assert.strictEqual(ks('job fair', ['job']), 1);
  assert.strictEqual(ks('jobless', ['job']), 0);
  assert.strictEqual(ks('패널 모집', ['대외활동']), 0.3);
  assert.strictEqual(ks('전산제 안내', ['행사']), 0.6);
});

test('등록금은 관련어 대상·출발점 모두 제외, 학사는 대상에서만 제외', () => {
  assert.strictEqual(ks('장학생 선발(등록금 전액)', ['수강신청']), 0);
  assert.deepStrictEqual(recommend([{ ...n('장학생 선발(등록금 전액)'), id: 'x' }], { keywords: ['수강신청'], now: NOW }), []);
  assert.deepStrictEqual(relatedWords('등록금'), []);
  assert.ok(!relatedWords('휴학').includes('등록금'));
  assert.strictEqual(ks('고촌학사 기숙사 모집', ['졸업']), 0);
  assert.strictEqual(ks('수강신청 안내', ['학사']), 0.6);
});

test('약한 단어는 확장 출발점이 아니고 본문에서는 0점', () => {
  assert.deepStrictEqual(relatedWords('교육생'), []);
  assert.strictEqual(ks('교육생 모집', ['교육생']), 1); // 직접 일치는 인정
  assert.strictEqual(ks('안내', ['취업'], '교육생 모집'), 0);
  assert.deepStrictEqual(recommend([{ ...n('안내', '교육생 모집'), id: 'x' }], { keywords: ['취업'], now: NOW }), []);
});

test('관련어는 가장 높은 점수, 같으면 긴 단어를 이유로', () => {
  const r = scoreNotice(n('채용연계형 양성과정'), { keywords: ['취업'], now: NOW });
  assert.deepStrictEqual(r.reasons, ["'취업' 관련 키워드 '채용연계' 포함"]);
  assert.deepStrictEqual(scoreNotice(n('신입사원 채용 안내'), { keywords: ['취업'], now: NOW }).reasons, ["'취업' 관련 키워드 '신입사원' 포함"]);
  // 제목 약한(0.3)보다 본문 직접(0.4)이 높음
  assert.strictEqual(ks('교육생 모집', ['취업'], '취업 연계'), 0.4);
});

test('영어·숫자 단어는 단어 단위(끝 s 허용), 한글 옆은 경계', () => {
  assert.strictEqual(ks('LOTTE Job Cafe', ['job']), 1);
  assert.strictEqual(ks('jobs for students', ['job']), 1);
  assert.strictEqual(ks('AI중심대학 안내', ['ai']), 1);
  assert.strictEqual(ks('SAINT 안내', ['ai']), 0);
  assert.strictEqual(ks('fairness 안내', ['행사']), 0);
  assert.strictEqual(ks('love affair', ['행사']), 0);
  assert.strictEqual(ks('CAREER FAIR 안내', ['취업']), 0.6); // career(강한)
  assert.strictEqual(ks('fair academic evaluation', ['행사']), 0.3); // fair는 약한 관련어
});

test('순위: 제목 약한 관련어(0.3) < 본문 직접 일치(0.4)', () => {
  const list = [{ ...n('교육생 모집'), id: 'w' }, { ...n('안내', '취업 지원'), id: 'b' }];
  assert.deepStrictEqual(recommend(list, { keywords: ['취업'], now: NOW }).map((x) => x.notice.id), ['b', 'w']);
});

test('경계: 오늘·구독 약한 관련어가 30일 전·비구독 강한 관련어를 앞설 수 있음(허용)', () => {
  const list = [
    { ...n('웹 인턴 모집'), id: 's', date: daysAgo(30), source: 'a' },
    { ...n('교육생 모집'), id: 'w', date: NOW, source: 'b' },
  ];
  // s: (0.6*0.6 + 0) / 0.8 = 0.45, w: (0.6*0.3 + 0.15 + 0.05) / 0.8 = 0.475
  assert.deepStrictEqual(recommend(list, { keywords: ['취업'], subscriptions: ['b'], now: NOW }).map((x) => x.notice.id), ['w', 's']);
});

test('이유 정렬: 약한 관련어보다 북마크 태그 이유가 앞', () => {
  const r = scoreNotice({ ...n('청년 교육생 모집'), tags: ['취업'] }, { keywords: ['취업'], bookmarkTagSets: [['취업']], now: NOW });
  assert.deepStrictEqual(r.reasons, ["북마크와 '취업' 태그 일치", "'취업' 관련 키워드 '교육생' 포함"]);
});

test('태그 사전(F-13)은 그대로', () => {
  const { makeTags } = require('../algorithms/tagger');
  assert.deepStrictEqual(makeTags('청년 AI 교육생 모집'), ['취업']);
});
