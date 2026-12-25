const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');
const { normalizeKeyword } = require('../controllers/meController');

test('관심 키워드 정규화: 앞뒤·연속 공백, 영문 소문자', () => {
  assert.strictEqual(normalizeKeyword('  Intern  '), 'intern');
  assert.strictEqual(normalizeKeyword('AI   해커톤'), 'ai 해커톤');
  assert.strictEqual(normalizeKeyword('   '), '');
});

test('제목 강조 조각 나누기(React 텍스트용, HTML 없음)', async () => {
  const { splitHighlights } = await import(pathToFileURL(path.join(__dirname, '../../client/src/utils/highlight.js')));
  const kinds = (t, terms) => splitHighlights(t, terms).map((s) => `${s.kind ?? '-'}:${s.text}`);
  // 키워드 대소문자 무시, 원문 표기 유지
  assert.deepStrictEqual(kinds('AI 인턴 모집', [{ text: 'ai', kind: 'keyword' }]), ['keyword:AI', '-: 인턴 모집']);
  // 검색어와 키워드가 함께, 겹치면 긴 쪽
  assert.deepStrictEqual(kinds('교내장학금 안내', [{ text: '장학', kind: 'search' }, { text: '장학금', kind: 'keyword' }]), ['-:교내', 'keyword:장학금', '-: 안내']);
  // 정규식 특수문자·태그 문자는 글자 그대로
  assert.deepStrictEqual(kinds('<b>(~12/28)</b>', [{ text: '(~12/28)', kind: 'search' }]), ['-:<b>', 'search:(~12/28)', '-:</b>']);
  // 강조할 것이 없으면 통째로
  assert.deepStrictEqual(kinds('공지', []), ['-:공지']);
});
