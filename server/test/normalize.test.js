// node --test : 실제 수집한 제목(2026-12-23)으로 마감 표기·태그 규칙 확인
const test = require('node:test');
const assert = require('node:assert');
const { extractDeadline, parseKstDate, normalizeNotice } = require('../crawler/normalize');
const { makeTags } = require('../algorithms/tagger');

test('마감 표기는 원문 그대로 추출', () => {
  const cases = [
    ['참가자 모집 안내(~12.22)', '~12.22'],
    ['자산 폐기 안내(~12/28(월))', '~12/28(월)'],
    ['근로학생 모집(~12/18(금) 18:00) (모집 연장)', '~12/18(금) 18:00'],
    ['SI Future-Ship 모집 (12/7~12/20)', '12/7~12/20'],
    ['참가자 모집 (~11/16 마감)', '~11/16'],
    ['연구장학생 모집(~9/30(수)까지)', '~9/30(수)'],
    ['인턴 및 1Q 경력직 채용(~1/3)', '~1/3'],
  ];
  for (const [title, want] of cases) assert.strictEqual(extractDeadline(title), want, title);
});

test('행사 날짜·끝 없는 기간은 마감으로 보지 않음', () => {
  for (const title of [
    '[홍보] 12/16(수) AI&Society Forum 개최 안내',
    '2026 소프트웨어융합대학 전산제 안내 (11/24, 화, 18시)',
    "롯데그룹 채용 '12월 공고 오픈' (12/1~)",
    '2026 하반기 신입사원 채용',
  ]) assert.strictEqual(extractDeadline(title), null, title);
});

test('태그: 제목 키워드 사전, 여러 개 가능, 없으면 빈 배열', () => {
  assert.deepStrictEqual(makeTags('[홍보] 무신사 MUSINSA ROOKIE 2기 서강대학교 채용설명회'), ['취업', '행사']);
  assert.deepStrictEqual(makeTags('[신규모집] 2026-2학기 차세대반도체연계전공 및 ELITE 장학생 모집 안내'), ['학사', '장학']);
  assert.deepStrictEqual(makeTags('장학금 신청 안내'), ['장학']);
  assert.deepStrictEqual(makeTags('AI 신약 설계 공모전(CUBE 2027)'), ['대외활동']);
  assert.deepStrictEqual(makeTags('[수강료 0원] 청년 AI Academy 교육생 모집'), ['취업']);
  assert.deepStrictEqual(makeTags('2026년도 겨울학기 GPU 클러스터 계정 신청 안내'), []);
});

test('날짜는 한국시간 자정으로 저장', () => {
  assert.strictEqual(parseKstDate('2026-12-23').toISOString(), '2026-12-22T15:00:00.000Z');
  assert.strictEqual(parseKstDate('12/23'), null);
});

test('필수 필드가 잘못되면 저장하지 않음(null), 다른 도메인 링크 거부', () => {
  const ok = { originId: '1', title: '채용 안내', url: 'https://computing.sogang.ac.kr/ko/x/detail/1', dateText: '2026-12-23' };
  const opt = { allowedHosts: ['computing.sogang.ac.kr'] };
  assert.ok(normalizeNotice('computing', ok, opt));
  assert.strictEqual(normalizeNotice('computing', { ...ok, title: '  ' }, opt), null);
  assert.strictEqual(normalizeNotice('computing', { ...ok, dateText: '' }, opt), null);
  assert.strictEqual(normalizeNotice('computing', { ...ok, url: 'https://evil.example.com/detail/1' }, opt), null);
});

test('목록 파서: 설정한 게시판의 상세 링크만 받고, 전부 다른 게시판이면 오류', () => {
  const { parseList, ParseError } = require('../crawler/adapters/computingHtml');
  const row = (href) =>
    `<tr><td class="board-list-number"><span>1</span></td><td class="board-list-title"><a href="${href}" title="제목">제목</a></td><td class="board-list-date">2026-12-23</td><td class="board-list-views">1,234</td></tr>`;
  const page = (...rows) => `<table><thead><tr><th>제목</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const LIST = 'https://computing.sogang.ac.kr/ko/community/career/list';

  const items = parseList(page(row('/ko/community/career/detail/3449?num=1'), row('/ko/community/news/detail/11')), LIST);
  assert.strictEqual(items[0].originId, '3449');
  assert.strictEqual(items[0].url, 'https://computing.sogang.ac.kr/ko/community/career/detail/3449');
  assert.strictEqual(items[0].views, 1234);
  assert.strictEqual(items[1].originId, null);

  assert.throws(() => parseList(page(row('/ko/community/news/detail/11')), LIST), ParseError);
  assert.throws(() => parseList('<div>no table</div>', LIST), ParseError);
});

test('sogangJson 목록: 날짜·링크·고정 여부, 다른 게시판 글 거부, 잘못된 응답은 오류', () => {
  const { parseList, ParseError } = require('../crawler/adapters/sogangJson');
  const cfg = { siteBase: 'https://www.sogang.ac.kr', bbsConfigFk: 3, allowedHosts: ['www.sogang.ac.kr'] };
  const json = {
    statusCode: 200,
    data: {
      list: [
        { pkId: 552178, title: '종합봉사실 근로장학생 모집(~26.12.27)', regDate: '20261221135105', viewCount: 121, isTop: 'Y', configId: 3 },
        { pkId: 1, title: '다른 게시판', regDate: '20261221135105', viewCount: 1, isTop: 'N', configId: 2 },
      ],
    },
  };
  const [a, b] = parseList(json, cfg);
  assert.strictEqual(a.url, 'https://www.sogang.ac.kr/ko/detail/552178?bbsConfigFk=3');
  assert.strictEqual(a.pinned, true);
  const doc = normalizeNotice('onestop', a, cfg);
  assert.strictEqual(doc.date.toISOString(), '2026-12-21T04:51:05.000Z');
  assert.strictEqual(doc.deadlineRaw, '~26.12.27');
  assert.deepStrictEqual(doc.tags, ['장학']);
  assert.strictEqual(b.originId, null);
  assert.strictEqual(normalizeNotice('onestop', b, cfg), null);
  assert.throws(() => parseList({ statusCode: 500 }, cfg), ParseError);
});

test('대표 홈페이지식 마감 표기', () => {
  assert.strictEqual(extractDeadline('[교외] 정수장학회 장학생 선발 안내(1/15 마감, 2학년)'), '1/15 마감');
  assert.strictEqual(extractDeadline('(인터넷 복학 신청기간 1/20~2/3) 복학 안내'), '1/20~2/3');
  assert.strictEqual(extractDeadline('하계 대청소에 따른 업무지연 안내(7/27)'), null);
});
