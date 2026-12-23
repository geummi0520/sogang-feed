// 검증된 출처 설정(sources 컬렉션 초기값). 사이트별 변수는 config에 둔다.
module.exports = [
  {
    _id: 'computing',
    name: '소프트웨어융합대학 학사공지',
    type: 'computingHtml',
    enabled: true, // 2026-12-23 robots.txt(Allow:/)·목록·상세·페이지네이션(?num=) 확인
    config: {
      baseUrl: 'https://computing.sogang.ac.kr',
      listUrl: 'https://computing.sogang.ac.kr/ko/community/academicNotice/list',
      allowedHosts: ['computing.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 40,
    },
  },
  {
    _id: 'computing-career',
    name: '소프트웨어융합대학 취업·인턴십',
    type: 'computingHtml',
    enabled: true, // 2026-12-23 목록 1·2페이지(?num=)·상세 확인, computing과 같은 파서
    config: {
      baseUrl: 'https://computing.sogang.ac.kr',
      listUrl: 'https://computing.sogang.ac.kr/ko/community/career/list',
      allowedHosts: ['computing.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 40,
    },
  },
  {
    _id: 'computing-external',
    name: '소프트웨어융합대학 대외정보',
    type: 'computingHtml',
    enabled: true, // 2026-12-23 목록 1·2페이지(?num=)·상세 확인, computing과 같은 파서
    config: {
      baseUrl: 'https://computing.sogang.ac.kr',
      listUrl: 'https://computing.sogang.ac.kr/ko/community/externalInfo/list',
      allowedHosts: ['computing.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 40,
    },
  },

  // 대표 홈페이지 JSON 게시판. 2026-12-23 robots.txt(Allow: /)·목록·상세 JSON 확인, bbsConfigFk는 화면 JS에서 확인
  {
    _id: 'academic',
    name: '학사공지',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 2,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
  {
    _id: 'onestop',
    name: 'OneStop Sogang',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 3,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
  {
    _id: 'scholarship',
    name: '장학공지',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 141,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
  {
    _id: 'story',
    name: '서강스토리 일반공지',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 1,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
  {
    _id: 'event',
    name: '행사·특강',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 142,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
  {
    _id: 'student',
    name: '학생지원 학생일반공지',
    type: 'sogangJson',
    enabled: true,
    config: {
      siteBase: 'https://www.sogang.ac.kr',
      apiBase: 'https://www.sogang.ac.kr/api/api/v1/mainKo',
      bbsConfigFk: 34,
      pageSize: 15,
      allowedHosts: ['www.sogang.ac.kr'],
      initialPages: 3,
      maxDetailPerRun: 50,
    },
  },
];
