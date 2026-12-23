// F-13 규칙 기반 자동 태그 (spec.md 4장 F-13 사전)
const TAG_RULES = {
  학사: ['수강신청', '학점', '복수전공', '휴학', '수업'],
  장학: ['장학금', '장학생', '장학'],
  취업: ['채용', '취업', '인턴', '직무'],
  대외활동: ['공모전', '서포터즈', '동아리', '대외활동'],
  행사: ['특강', '설명회', '세미나', '워크숍'],
  연구: ['연구실', '학부연구생', '연구참여'],
};

function makeTags(text) {
  const t = (text || '').toLowerCase();
  return Object.entries(TAG_RULES)
    .filter(([, words]) => words.some((w) => t.includes(w.toLowerCase())))
    .map(([tag]) => tag);
}

module.exports = { TAG_RULES, makeTags };
