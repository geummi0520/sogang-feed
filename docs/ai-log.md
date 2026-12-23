# AI 사용 기록

AI(Claude Code)가 만든 부분과 사용자가 확인·수정한 부분을 구분해 기록한다.

| 날짜 | 파일 | AI가 한 것 | 사용자가 확인·수정한 것 |
| - | - | - | - |
| 2026-12-23 | .gitignore, .env.example, docs/ai-log.md | git init, 무시 목록·환경변수 예시·기록 파일 생성 | |
| 2026-12-23 | server/package.json | server 폴더 구조 생성, 패키지 설치, `npm run crawl` 스크립트 등록 | |
| 2026-12-23 | server/crawler/adapters/computingHtml.js | computing 목록·상세 HTML 실제 응답 확인 후 파서 작성(페이지 번호 `?num=N`은 JS 번들에서 확인) | |
| 2026-12-23 | server/crawler/http.js, normalize.js, sources.js | 도메인별 1초 간격 요청 큐, 공통 스키마 정규화(KST 날짜, 마감 표기, 이메일 제거), 출처 설정 | |
| 2026-12-23 | server/algorithms/tagger.js | spec F-13 사전 기반 태그 함수 | |
| 2026-12-23 | server/models/Notice.js, Source.js, config/ | spec 7.1·7.3 스키마와 인덱스, .env 로딩·DB 연결 | |
| 2026-12-23 | server/services/crawlService.js, scripts/crawl.js | 수집→upsert→sources 상태 갱신, 중복 실행 방지. 로컬 임시 MongoDB에서 4회 실행해 중복 0건 확인 | |
