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
];
