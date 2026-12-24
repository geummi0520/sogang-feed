// 출처별 짧은 이름과 배지 색. 서버의 source ID 기준(server/crawler/sources.js).
const META = {
  academic: { label: '학사공지', chip: '학사', tone: 'blue' },
  scholarship: { label: '장학공지', chip: '장학', tone: 'amber' },
  onestop: { label: 'OneStop', chip: 'OneStop', tone: 'green' },
  event: { label: '행사·특강', chip: '행사·특강', tone: 'pink' },
  student: { label: '학생지원', chip: '학생지원', tone: 'teal' },
  story: { label: '서강스토리', chip: '서강스토리', tone: 'purple' },
  computing: { label: 'SW융합대 학사', chip: 'SW학사', tone: 'stone' },
  'computing-career': { label: 'SW융합대 취업', chip: 'SW취업', tone: 'stone' },
  'computing-external': { label: 'SW융합대 대외', chip: 'SW대외', tone: 'stone' },
};
const ORDER = Object.keys(META);

export function sourceMeta(id, name) {
  return META[id] || { label: name || id, chip: name || id, tone: 'stone' };
}

export function sortSources(list) {
  const rank = (id) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);
  return [...list].sort((a, b) => rank(a.id) - rank(b.id));
}
