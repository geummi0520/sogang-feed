import { formatKstShort, STATUS_TEXT } from '../utils/format';
import { sourceMeta } from '../utils/sourceMeta';

// F-11: 출처별 마지막 정상 수집 시각과 상태(정상·지연·수집 전). 최근 시도가 실패해도 이전 데이터가 있으면 '지연'.
export default function SourceStatus({ sources, status }) {
  return (
    <section className="card status-card">
      <h2 className="status-title">게시판별 마지막 정상 수집</h2>
      {status === 'loading' && <p className="status-empty">불러오는 중…</p>}
      {status === 'error' && <p className="status-empty">수집 상태를 불러오지 못했어요.</p>}
      <ul className="status-list">
        {sources.map((s) => (
          <li key={s.id} title={s.status === 'delayed' ? `${s.name} · 마지막 정상 수집 데이터를 보여 주는 중` : s.name}>
            <span className={`status-dot is-${s.status}`} />
            <span className="status-name">{sourceMeta(s.id, s.name).label}</span>
            <span className="status-time">
              {s.lastSuccessAt ? `${formatKstShort(s.lastSuccessAt)} · ` : ''}
              <span className={`status-word is-${s.status}`}>{STATUS_TEXT[s.status] ?? s.status}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
