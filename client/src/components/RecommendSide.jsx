import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { SourceBadge, DeadlineBadge } from './Badges';
import { CloseIcon } from './Icons';
import { topReason } from '../utils/recommendReason';

// 키워드 등록 안내를 닫으면 이 브라우저에서 그 계정에는 다시 띄우지 않는다.
// 데스크톱 카드·모바일 카드가 같은 값을 보도록 localStorage + 구독자 목록으로 공유한다.
const dismissKey = (username) => `sf.recPromptDismissed:${username}`;
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function readDismissed(username) {
  try {
    return Boolean(username) && localStorage.getItem(dismissKey(username)) === '1';
  } catch {
    return false;
  }
}
function useDismissed(username) {
  const dismissed = useSyncExternalStore(subscribe, () => readDismissed(username));
  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(username), '1');
    } catch {
      /* 저장할 수 없는 환경이면 다음 방문 때 다시 보일 수 있음 */
    }
    listeners.forEach((fn) => fn());
  };
  return [dismissed, dismiss];
}

// 로그인했지만 키워드·북마크 신호가 없을 때: 키워드 등록 안내 + 마이페이지로 가는 버튼 + 닫기
function KeywordPrompt({ onClose, strip }) {
  return (
    <div className={`rec-prompt${strip ? ' is-strip' : ''}`}>
      <button type="button" className="rec-prompt-close" onClick={onClose} aria-label="추천 안내 닫기">
        <CloseIcon width={18} height={18} />
      </button>
      {strip && <h2 className="rec-prompt-title">추천 공지</h2>}
      <p>관심 키워드를 등록하면 맞춤 공지를 추천해 드려요.</p>
      <Link to="/me#keywords" className="btn btn-primary rec-prompt-btn">키워드 등록하기</Link>
    </div>
  );
}

// 추천 요약(F-10). variant="side": 데스크톱 오른쪽 목록 / variant="strip": 모바일·태블릿 가로로 넘기는 카드
// 맞춤 추천일 때만 목록을 보여준다(최근 공지 대체는 아래 공지 목록과 겹쳐서 안내만).
export default function RecommendSide({ me, rec, variant = 'side' }) {
  const [dismissed, dismiss] = useDismissed(me?.username ?? '');
  const data = rec?.data;
  const strip = variant === 'strip';
  const personalized = data?.mode === 'personalized' && data.items.length > 0;
  // 키워드도 북마크도 없으면 추천 응답을 기다리지 않고 바로 안내(응답이 오면 응답 기준)
  const noSignal = Boolean(me) && (data
    ? data.mode === 'recent' && data.fallbackReason === 'no-signal'
    : me.keywords.length === 0 && me.bookmarkCount === 0);

  if (noSignal) {
    if (dismissed) return null;
    return strip ? <KeywordPrompt strip onClose={dismiss} /> : (
      <section className="card side-card rec-side">
        <div className="card-head"><h2>추천 공지</h2></div>
        <KeywordPrompt onClose={dismiss} />
      </section>
    );
  }
  if (strip && !personalized) return null;

  return (
    <section className={strip ? 'rec-strip' : 'card side-card rec-side'}>
      <div className="card-head">
        <h2>추천 공지</h2>
        {personalized && <span className="card-meta">관심 키워드·구독 기반</span>}
      </div>
      {!personalized && (
        <p className="side-empty">
          {!me
            ? '로그인하고 관심 키워드를 등록하면 맞춤 공지를 추천해 드려요.'
            : !data
              ? rec?.status === 'error' ? '추천을 불러오지 못했어요.' : '불러오는 중…'
              : <>관심 키워드와 맞는 최근 30일 공지가 없어요. <Link to="/me#keywords" className="side-link">키워드 바꾸기</Link></>}
        </p>
      )}
      {personalized && (
        <ul className={strip ? 'rec-strip-list' : 'side-rec'}>
          {data.items.map((n) => (
            <li key={n.id}>
              <Link to={`/notices/${n.id}`}>
                <span className="badge-row"><SourceBadge source={n.source} name={n.sourceName} /><DeadlineBadge deadline={n.deadline} raw={n.deadlineRaw} /></span>
                <span className="side-rec-title">{n.title}</span>
                <span className="side-rec-reason">{topReason(n.reasons)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
