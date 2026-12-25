# 서강피드 (Sogang Feed)

서강대학교 여러 게시판의 공지를 한곳에 모아 통합 검색, 구독 피드, 북마크, 관심 키워드 강조, 맞춤 추천을 제공하는 반응형 웹 서비스입니다. 인터넷 프로그래밍 기말 프로젝트입니다.

- 배포 URL: https://sogang-feed.onrender.com

## 주요 기능

| 기능 | 내용 |
| - | - |
| 공지 수집 (F-01) | 소프트웨어융합대학 3개 게시판(HTML) + 대표 홈페이지 6개 게시판(JSON)을 수집·정규화해 MongoDB에 저장 |
| 통합 목록·검색 (F-02, F-05) | 최신순 목록, 검색어·복수 게시판·기간·피드 범위 조합 검색 |
| 회원가입·로그인 (F-03) | 자체 계정, bcrypt 해시, 세션(MongoDB 저장) |
| 게시판 구독 (F-04) | 구독한 게시판만 모은 "내 피드" |
| 공지 상세 (F-06) | 본문(길면 접기·펼치기), 출처, 날짜, 원문 링크 |
| 북마크 (F-07) | 저장·해제, 마이페이지 목록, 열람 기록 |
| 북마크 리마인더 (F-08) | 마감 7일 이내(24시간 미확인) 북마크를 먼저, 그다음 72시간 넘게 다시 열지 않은 북마크를 홈 맨 위에 최대 3개 표시, "확인했어요"로 숨김 |
| 마감 배지 (F-08) | 제목의 마감 표기에서 마감일을 계산해 "1/15 마감"·"D-3"·"오늘 마감"·"마감됨" 표시 |
| 관심 키워드 (F-09) | 최대 10개, 공지 제목에서 강조 |
| 맞춤 추천 (F-10) | 키워드·북마크 태그·최신성·구독 점수로 최대 5개 추천(마감 지난 공지 제외), 추천 이유 표시 |
| 수집 상태 (F-11) | 게시판별 마지막 정상 수집 시각과 상태(정상·지연·수집 전) |
| 규칙 기반 태그 (F-13) | 제목에 키워드 사전을 적용해 학사·장학·취업 등 태그 부여 |

## 스택

- **server**: Node.js, Express, Mongoose(MongoDB Atlas), axios + cheerio, express-session + connect-mongo, bcrypt, node-cron
- **client**: React, Vite, React Router, CSS
- 배포 시 Express가 React 빌드 파일과 `/api`를 같은 출처로 제공합니다.

## 공지 수집 방식: 로컬 수집

**수집은 배포 서버가 아니라 노트북에서 `npm run crawl`로 합니다.**

- **이유**: 학교 사이트가 해외 IP 접속을 차단합니다. 배포 서버(Render)는 해외에 있어서, 정기 수집을 돌렸을 때 대표 홈페이지(www.sogang.ac.kr) 게시판 수집이 실패했습니다. 국내 네트워크의 노트북에서는 모든 게시판이 정상 수집됩니다.
- **구조**: 노트북에서 수집한 결과를 MongoDB Atlas에 저장하고, 배포 서버는 같은 DB를 읽어 화면에 보여 줍니다.
- **배포 서버 설정**: 정기 수집(`CRAWL_CRON`)은 코드 기본값이 꺼져 있고, Render 환경변수에도 넣지 않습니다.
- **수집 상태 표시**: 마지막 정상 수집 시각을 기준으로 보여 줍니다. 최근 시도가 실패해도 이전 데이터가 있으면 "지연"으로 표시하고 그 데이터를 계속 제공합니다.

수집 규칙은 다음과 같습니다.

- robots.txt를 지키고, 같은 도메인 요청 사이에 1초 이상 간격을 둡니다. robots.txt가 막은 게시판(취업지원팀)은 수집하지 않습니다.
- 같은 공지는 `(source, originId)` 고유 인덱스로 upsert해서, 여러 번 수집해도 중복이 생기지 않습니다.
- 대표 홈페이지는 중간 인증서를 보내지 않아 `server/crawler/certs/`의 중간 인증서를 함께 사용합니다.

```bash
# 프로젝트 루트에서
npm --prefix server run crawl                      # 모든 게시판, 최신 2페이지
npm --prefix server run crawl -- --pages=3         # 페이지 수 지정
npm --prefix server run crawl -- --source=computing  # 특정 게시판만
```

## 로컬 실행

1. 루트에 `.env`를 만들고 `.env.example`의 변수를 채웁니다. 필수는 `MONGODB_URI`, `SESSION_SECRET`입니다.
2. 의존성을 설치합니다.
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
3. 개발 서버를 켭니다. 터미널 두 개가 필요합니다.
   ```bash
   npm --prefix server run dev   # API: http://localhost:3000
   npm --prefix client run dev   # 화면: http://localhost:5173 (/api는 3000으로 프록시)
   ```
4. 공지 데이터가 없으면 `npm --prefix server run crawl`로 먼저 수집합니다.
5. 테스트: `npm --prefix server test`

### 시연용 계정 (리마인더 확인)

리마인더는 북마크하고 72시간이 지나야 보여서, 시연용 계정을 만드는 스크립트를 두었습니다. 사용자 북마크의 저장·열람 시각만 과거로 두고, 공지 데이터의 날짜는 바꾸지 않습니다.

```bash
npm --prefix server run seed:demo -- --password=<8자 이상 비밀번호> [--username=demo2026]
```

- 계정이 없으면 만들고, 있으면 초기화합니다. 비밀번호는 저장소에 남기지 않도록 실행할 때 지정합니다(`.env`의 `DEMO_PASSWORD`도 가능).
- 북마크 5개를 넣습니다: 북마크한 지 4일 3개, 열람 후 5일 1개(리마인더 대상), 방금 열어 본 1개(대상 아님). 관심 키워드는 장학·인턴입니다.

## 배포 (Render)

- Build Command: `npm run build` (server·client 설치, client 빌드)
- Start Command: `npm start`
- 환경변수: `MONGODB_URI`, `SESSION_SECRET`만 설정합니다. 수집 관련 변수(`CRAWL_CRON` 등)는 넣지 않습니다.
- 무료 인스턴스가 잠들지 않도록 cron-job.org에서 `/api/health`를 10분마다 호출합니다.

## 폴더 구조

```
client/            React (Vite)
server/
  routes/ controllers/ models/ middleware/ services/ utils/
  algorithms/      tagger.js(태그 규칙), recommend.js(추천 점수), reminder.js(리마인더 판단)
  crawler/         adapters/(게시판별 파서), normalize.js, scheduler.js
  scripts/         crawl.js(npm run crawl), seedDemo.js(npm run seed:demo), retag.js(npm run retag: 저장된 제목으로 태그·마감 재계산), refetchBodies.js(npm run refetch-bodies: 잘린 본문 다시 받기)
  test/            node --test 단위 테스트
```

## AI 사용 구분

교수님 요구에 따라 AI(Claude Code)가 한 부분과 직접 한 부분을 구분해 `docs/ai-log.md`에 날짜·파일별로 기록했습니다.
