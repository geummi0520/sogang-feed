# 서강피드 (Sogang Feed)

**여기저기 흩어진 서강대 공지, 한 번에 모아 보세요.**

여러 게시판의 공지를 모아 검색하고, 관심 있는 공지를 추천받고,<br>
북마크한 공지는 마감 전에 다시 챙겨 주는 반응형 웹 서비스입니다.

[**서비스 바로가기**](https://sogang-feed.onrender.com) · 인터넷 프로그래밍 기말 프로젝트

<br>

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black)

> 서강대학교 비공식 학생 프로젝트입니다. 공지의 원문과 정확한 내용은 각 게시판의 원문 링크에서 확인해 주세요.

<br>

## 화면

<table>
  <tr>
    <td align="center"><b>홈</b></td>
    <td align="center"><b>공지 상세</b></td>
    <td align="center"><b>검색</b></td>
    <td align="center"><b>마이페이지</b></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/mobile-home.png" width="200" alt="모바일 홈 화면: 리마인더, 추천 공지, 공지 목록"></td>
    <td><img src="docs/screenshots/mobile-detail.png" width="200" alt="공지 상세 화면: 마감 띠, 북마크, 원문 보기"></td>
    <td><img src="docs/screenshots/mobile-search.png" width="200" alt="검색 화면: 관심 키워드 칩과 검색 결과"></td>
    <td><img src="docs/screenshots/mobile-mypage.png" width="200" alt="마이페이지: 구독 게시판, 관심 키워드, 북마크"></td>
  </tr>
</table>

<img src="docs/screenshots/desktop-home.png" alt="데스크톱 홈 화면: 왼쪽 목록, 오른쪽 추천 공지" width="100%">

<br>

## 주요 기능

### 공지 모아 보기

| 기능               | 설명                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| **공지 수집**      | 대표 홈페이지 6개 게시판(JSON)과 소프트웨어융합대학 3개 게시판(HTML)을 수집해 하나의 형식으로 저장 |
| **통합 목록·검색** | 최신순 목록, 검색어·게시판·기간을 조합한 검색                                                      |
| **내 피드**        | 구독한 게시판의 공지만 모아 보기                                                                   |
| **공지 상세**      | 본문 미리보기, 게시일, 원문 링크                                                                   |
| **수집 상태**      | 게시판별 마지막 정상 수집 시각과 상태(정상·지연·수집 전)                                           |

### 나에게 맞춘 기능

| 기능                | 설명                                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| **관심 키워드**     | 최대 10개 등록, 목록에서 제목 강조                                                             |
| **맞춤 추천**       | 키워드·북마크 태그·최신성·구독을 점수로 계산해 최대 5개 추천                                   |
| **북마크**          | 공지 저장·해제, 마이페이지에서 모아 보기                                                       |
| **북마크 리마인더** | 마감이 7일 안으로 다가온 북마크와 72시간 넘게 다시 열지 않은 북마크를 홈 맨 위에 최대 3개 표시 |
| **마감 배지**       | 제목의 마감 표기로 마감일을 계산해 `~1/15 마감` · `D-3` · `오늘 마감` · `마감됨` 표시          |

<br>

## 이렇게 동작해요

```
학교 게시판 ──(노트북에서 수집)──▶ MongoDB Atlas ◀──(조회)── Render 서버 ──▶ 브라우저
                                                     Express /api + React 빌드
```

- 브라우저는 `fetch`로 `/api`를 호출하고, JSON 응답으로 화면을 갱신합니다.
- 화면은 원본 사이트가 아니라 DB만 조회하므로, 원본 사이트에 장애가 있어도 서비스는 그대로 동작합니다.

### 추천 점수

```
점수 = 0.60 × 키워드 일치 + 0.20 × 북마크 유사도 + 0.15 × 최신성 + 0.05 × 구독
```

| 요소              | 계산                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------ |
| **키워드 일치**   | 제목 일치 1, 관련어 제목 일치 0.6, 본문 일치 0.4, 관련어 본문 일치 0.2를 합해 최대 1 |
| **북마크 유사도** | 공지 태그와 북마크한 공지 태그의 Jaccard 유사도 중 최댓값                            |
| **최신성**        | 최근 30일 안에서 최근일수록 높음                                                     |
| **구독**          | 구독한 게시판이면 1                                                                  |

키워드나 북마크 정보가 없으면 그 요소를 빼고 남은 가중치로 다시 계산합니다. "취업"을 등록하면 같은 태그 사전에 있는 "인턴", "채용"도 관련어로 찾습니다.

### 마감 탐지

공지 제목의 `(~12/27)`, `1/15 마감`, `1월 3일까지` 같은 표기를 규칙으로 찾아 마감일을 계산합니다. 연도가 없으면 게시일을 기준으로 정합니다.

- 저장된 공지 374건 중 109건에서 마감을 찾았고, 검토 결과 정밀도와 재현율은 각각 약 97%였습니다.
- 제목만 보기 때문에, 본문에만 마감이 적힌 공지는 찾지 못합니다.

<br>

## 공지 수집

> 2026년 12월 25일부터 학교가 보안을 이유로 해외 IP의 접속을 일시 차단했습니다. 배포 서버(Render)는 해외에 있어서, **수집은 국내 환경(노트북)에서 실행**하고 배포 서버는 같은 DB를 읽어 보여 줍니다.

- robots.txt를 지키고, 같은 도메인 요청 사이에 1초 이상 간격을 둡니다. robots.txt로 수집을 막은 취업지원팀은 수집하지 않습니다.
- 같은 공지는 `(source, originId)` 고유 인덱스로 upsert해서, 여러 번 수집해도 중복이 생기지 않습니다.
- 대표 홈페이지는 중간 인증서를 보내지 않아, `server/crawler/certs/`의 중간 인증서를 함께 사용합니다.

```bash
npm --prefix server run crawl                        # 모든 게시판, 최신 2페이지
npm --prefix server run crawl -- --pages=3           # 페이지 수 지정
npm --prefix server run crawl -- --source=computing  # 특정 게시판만
```

<br>

## 로컬 실행

**1. 환경변수**

루트의 `.env.example`을 복사해 `.env`를 만들고 값을 채웁니다.

| 변수                 | 설명                    |
| -------------------- | ----------------------- |
| **`MONGODB_URI`**    | MongoDB Atlas 연결 주소 |
| **`SESSION_SECRET`** | 세션 서명용 임의 문자열 |

**2. 설치와 실행** (터미널 두 개)

```bash
npm --prefix server install
npm --prefix client install

npm --prefix server run dev   # API   http://localhost:3000
npm --prefix client run dev   # 화면  http://localhost:5173  (/api는 3000으로 프록시)
```

공지 데이터가 없으면 `npm --prefix server run crawl`로 먼저 수집합니다.

**3. 테스트**

```bash
npm --prefix server test
```

<br>

## 시연용 계정

리마인더는 북마크하고 72시간이 지나야 보이기 때문에, 시연용 계정을 만드는 스크립트를 두었습니다. 사용자 북마크의 저장·열람 시각만 과거로 두고, 공지 데이터는 바꾸지 않습니다.

```bash
npm --prefix server run seed:demo -- --password=<8자 이상> [--username=demo2026]
```

- 계정이 없으면 만들고, 있으면 초기화합니다. 비밀번호는 저장소에 남지 않도록 실행할 때 지정합니다(`.env`의 `DEMO_PASSWORD`도 가능).
- 북마크 5개(리마인더 대상 4개, 방금 열어 본 1개)와 관심 키워드(장학, 인턴)를 넣습니다.

<br>

## 배포 (Render)

| 항목              | 값                                                |
| ----------------- | ------------------------------------------------- |
| **Build Command** | `npm run build` (server·client 설치, client 빌드) |
| **Start Command** | `npm start`                                       |
| **환경변수**      | `MONGODB_URI`, `SESSION_SECRET`                   |

Express가 React 빌드 파일과 `/api`를 같은 주소에서 제공해서, 세션 쿠키를 별도 설정 없이 사용합니다.

<br>

## 폴더 구조

```
client/                React (Vite)
server/
├─ routes/ controllers/ models/ middleware/ services/ utils/
├─ algorithms/         tagger.js · recommend.js · reminder.js
├─ crawler/            adapters/ · normalize.js · scheduler.js
├─ scripts/
│  ├─ crawl.js         npm run crawl
│  ├─ seedDemo.js      npm run seed:demo
│  ├─ retag.js         npm run retag (저장된 제목으로 태그·마감 재계산)
│  └─ refetchBodies.js npm run refetch-bodies (잘린 본문 다시 받기)
└─ test/               node --test 단위 테스트
docs/                  기능명세서, 화면 캡처
```
