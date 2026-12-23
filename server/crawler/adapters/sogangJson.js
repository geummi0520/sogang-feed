// 서강대 대표 홈페이지(www.sogang.ac.kr) 게시판 JSON 어댑터
// 홈페이지 화면이 쓰는 데이터 요청(공식 Open API로 확인된 것은 아님). 2026-12-23 실제 응답으로 확인:
// - 목록: GET /api/api/v1/mainKo/BbsData/boardList?pageNum&pageSize&bbsConfigFk&category&regDateFrom&title&content&username
//   -> { statusCode:200, data:{ total, pages, list:[{ pkId, title, regDate:"YYYYMMDDHHmmss", viewCount, isTop, configId, link, ... }] } }
//   고정공지(isTop=Y)는 매 페이지 반복되지 않고 앞쪽에 한 번만 나온다.
// - 상세: GET /api/api/v1/mainKo/BbsData?pkId={id} -> { statusCode:200, data:{ content:"<p>..</p>", configPkId, del, ... } }
// - 원문 화면: /ko/detail/{pkId}?bbsConfigFk={id}
// - 게시판 ID(bbsConfigFk)는 각 화면의 JS 코드에서 확인: 학사 2, OneStop 3, 장학 141, 서강스토리 일반 1, 행사·특강 142, 학생지원 34
const http = require('../http');
const { htmlToText } = require('../htmlText');

class ParseError extends Error {}

function listUrl(cfg, page) {
  const q = new URLSearchParams({
    pageNum: String(page),
    pageSize: String(cfg.pageSize || 15),
    bbsConfigFk: String(cfg.bbsConfigFk),
    category: '',
    regDateFrom: '',
    title: '',
    content: '',
    username: '',
  });
  return `${cfg.apiBase}/BbsData/boardList?${q}`;
}

// "20261221135105" -> "2026-12-21 13:51:05" (normalize.parseKstDate가 KST로 해석)
function regDateText(v) {
  const m = String(v || '').match(/^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?$/);
  if (!m) return '';
  return `${m[1]}-${m[2]}-${m[3]} ${m[4] || '00'}:${m[5] || '00'}:${m[6] || '00'}`;
}

function parseList(json, cfg) {
  if (!json || json.statusCode !== 200 || !json.data || !Array.isArray(json.data.list)) {
    throw new ParseError(`목록 응답 형식이 예상과 다릅니다(statusCode=${json && json.statusCode}).`);
  }
  return json.data.list.map((x) => {
    // 다른 게시판 글이 섞이면 저장하지 않는다(originId null -> normalize에서 거부)
    const sameBoard = Number(x.configId) === Number(cfg.bbsConfigFk);
    const id = x.pkId != null && /^\d+$/.test(String(x.pkId)) ? String(x.pkId) : null;
    return {
      originId: sameBoard ? id : null,
      title: x.introduceTitle ? `[${x.introduceTitle}] ${x.title}` : x.title, // 홈페이지 화면과 같은 규칙
      url: id ? `${cfg.siteBase}/ko/detail/${id}?bbsConfigFk=${cfg.bbsConfigFk}` : null,
      dateText: regDateText(x.regDate),
      category: null, // 목록에 게시판 분류 필드가 따로 없음(제목 앞 [..]은 작성자가 쓴 말머리)
      views: Number.isFinite(x.viewCount) ? x.viewCount : null,
      pinned: x.isTop === 'Y',
    };
  });
}

async function fetchListPage(cfg, page) {
  const res = await http.get(listUrl(cfg, page), { headers: { Accept: 'application/json' } });
  return parseList(res.data, cfg);
}

// 상세 본문 평문. raw는 목록에서 만든 항목(originId 사용)
async function fetchDetailText(url, raw, cfg) {
  const res = await http.get(`${cfg.apiBase}/BbsData?pkId=${encodeURIComponent(raw.originId)}`, {
    headers: { Accept: 'application/json' },
  });
  const d = res.data && res.data.data;
  if (!res.data || res.data.statusCode !== 200 || !d) throw new ParseError('상세 응답 형식이 예상과 다릅니다.');
  if (Number(d.configPkId) !== Number(cfg.bbsConfigFk)) throw new ParseError('상세의 게시판 ID가 다릅니다.');
  return htmlToText(d.content || '') || '';
}

module.exports = { parseList, fetchListPage, fetchDetailText, regDateText, ParseError };
