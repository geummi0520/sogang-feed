// 소프트웨어융합대학(computing.sogang.ac.kr) 게시판 HTML 어댑터
// 2026-12-23 실제 응답으로 확인한 구조:
// - 목록: {listUrl}?num={page}  (SSR. page/pageIndex 등은 무시되고 num만 동작)
// - 행: table tbody tr  /  고정공지 행은 td.board-list-number 안에 span.board-list-notice
//   td.board-list-category, td.board-list-title > a[href=/ko/.../detail/{id}],
//   td.board-list-author, td.board-list-date(YYYY-MM-DD), td.board-list-views
// - 페이지당 고정공지 3개(매 페이지 반복) + 일반 10개
// - 같은 구조 확인(2026-12-23): /ko/community/career/list(고정 4, 종류 열 없음),
//   /ko/community/externalInfo/list(고정 2, 종류 열 없음). 상세 링크에 ?num= 붙음.
// - 상세 본문: .board-detail-reading-area .sg-content
const cheerio = require('cheerio');
const http = require('../http');
const { htmlToText } = require('../htmlText');

class ParseError extends Error {}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

// listUrl: 설정한 게시판 목록 주소. 상세 링크가 같은 게시판(.../{board}/detail/{id})인 행만 받는다.
function parseList(html, listUrl) {
  const $ = cheerio.load(html);
  const table = $('table').filter((_, t) => $(t).find('td.board-list-title').length > 0 || $(t).find('th').text().includes('제목'));
  if (table.length === 0) {
    throw new ParseError('목록 테이블(td.board-list-title)을 찾지 못했습니다. 구조가 바뀌었을 수 있습니다.');
  }
  const detailPrefix = new URL(listUrl).pathname.replace(/\/list\/?$/, '/detail/');

  const items = [];
  let otherBoard = 0;
  table.first().find('tbody tr').each((_, tr) => {
    const row = $(tr);
    const a = row.find('td.board-list-title a').first();
    const href = a.attr('href') || '';
    // career/externalInfo는 상세 링크에 ?num={page}가 붙는다 -> 같은 공지가 같은 url을 갖도록 제거
    let url = null;
    let originId = null;
    if (href) {
      const u = new URL(href, listUrl);
      u.search = '';
      u.hash = '';
      url = u.toString();
      const m = u.pathname.match(/^(.*\/detail\/)(\d+)\/?$/);
      if (m && m[1] === detailPrefix) originId = m[2];
      else if (m) otherBoard++;
    }
    const viewsText = clean(row.find('td.board-list-views').text()).replace(/,/g, '');
    items.push({
      originId, // 다른 게시판 링크면 null -> normalize에서 저장 거부
      title: clean(a.attr('title') || a.text()),
      url,
      dateText: clean(row.find('td.board-list-date').text()),
      category: clean(row.find('td.board-list-category').text()) || null,
      views: /^\d+$/.test(viewsText) ? Number(viewsText) : null,
      pinned: row.find('td.board-list-number .board-list-notice').length > 0,
    });
  });
  if (items.length > 0 && otherBoard === items.length) {
    throw new ParseError(`목록의 상세 링크가 모두 ${detailPrefix} 가 아닙니다. 게시판 주소 설정을 확인하세요.`);
  }
  return items;
}

// 상세 HTML -> 평문
function parseDetailText(html) {
  const text =
    htmlToText(html, '.board-detail-reading-area .sg-content') ?? htmlToText(html, '.board-detail-reading-area');
  if (text === null) throw new ParseError('상세 본문(.board-detail-reading-area)을 찾지 못했습니다.');
  return text;
}

async function fetchListPage(config, page) {
  const url = `${config.listUrl}?num=${page}`;
  const res = await http.get(url, { responseType: 'text' });
  return parseList(res.data, config.listUrl);
}

async function fetchDetailText(url) {
  const res = await http.get(url, { responseType: 'text' });
  return parseDetailText(res.data);
}

module.exports = { parseList, parseDetailText, fetchListPage, fetchDetailText, ParseError };
