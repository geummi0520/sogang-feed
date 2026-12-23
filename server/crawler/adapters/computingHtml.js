// 소프트웨어융합대학(computing.sogang.ac.kr) 게시판 HTML 어댑터
// 2026-12-23 실제 응답으로 확인한 구조:
// - 목록: {listUrl}?num={page}  (SSR. page/pageIndex 등은 무시되고 num만 동작)
// - 행: table tbody tr  /  고정공지 행은 td.board-list-number 안에 span.board-list-notice
//   td.board-list-category, td.board-list-title > a[href=/ko/.../detail/{id}],
//   td.board-list-author, td.board-list-date(YYYY-MM-DD), td.board-list-views
// - 페이지당 고정공지 3개(매 페이지 반복) + 일반 10개
// - 상세 본문: .board-detail-reading-area .sg-content
const cheerio = require('cheerio');
const http = require('../http');

class ParseError extends Error {}

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function parseList(html, baseUrl) {
  const $ = cheerio.load(html);
  const table = $('table').filter((_, t) => $(t).find('td.board-list-title').length > 0 || $(t).find('th').text().includes('제목'));
  if (table.length === 0) {
    throw new ParseError('목록 테이블(td.board-list-title)을 찾지 못했습니다. 구조가 바뀌었을 수 있습니다.');
  }

  const items = [];
  table.first().find('tbody tr').each((_, tr) => {
    const row = $(tr);
    const a = row.find('td.board-list-title a').first();
    const href = a.attr('href') || '';
    const m = href.match(/\/detail\/(\d+)(?:[/?#]|$)/);
    const viewsText = clean(row.find('td.board-list-views').text()).replace(/,/g, '');
    items.push({
      originId: m ? m[1] : null,
      title: clean(a.attr('title') || a.text()),
      url: href ? new URL(href, baseUrl).toString() : null,
      dateText: clean(row.find('td.board-list-date').text()),
      category: clean(row.find('td.board-list-category').text()) || null,
      views: /^\d+$/.test(viewsText) ? Number(viewsText) : null,
      pinned: row.find('td.board-list-number .board-list-notice').length > 0,
    });
  });
  return items;
}

// 상세 HTML -> 평문. 블록 요소 경계는 줄바꿈으로 보존한다.
function parseDetailText(html) {
  const $ = cheerio.load(html);
  const area = $('.board-detail-reading-area .sg-content').first();
  const root = area.length ? area : $('.board-detail-reading-area').first();
  if (!root.length) throw new ParseError('상세 본문(.board-detail-reading-area)을 찾지 못했습니다.');
  root.find('script, style, img, iframe').remove();
  root.find('br').replaceWith('\n');
  root.find('p, div, li, tr, h1, h2, h3, h4, h5, h6').each((_, el) => {
    $(el).append('\n');
  });
  return root
    .text()
    .replace(/ /g, ' ')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

async function fetchListPage(config, page) {
  const url = `${config.listUrl}?num=${page}`;
  const res = await http.get(url, { responseType: 'text' });
  return parseList(res.data, config.baseUrl);
}

async function fetchDetailText(url) {
  const res = await http.get(url, { responseType: 'text' });
  return parseDetailText(res.data);
}

module.exports = { parseList, parseDetailText, fetchListPage, fetchDetailText, ParseError };
