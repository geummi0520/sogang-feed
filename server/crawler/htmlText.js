// 원본 HTML 조각 -> 평문 (블록 요소 경계는 줄바꿈으로 보존). 스크립트·이미지 등은 버린다.
const cheerio = require('cheerio');

function htmlToText(html, rootSelector) {
  const $ = cheerio.load(`<div id="__root">${html || ''}</div>`);
  let root = $('#__root');
  if (rootSelector) root = root.find(rootSelector).first();
  if (!root.length) return null;
  root.find('script, style, img, iframe, noscript').remove();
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

module.exports = { htmlToText };
