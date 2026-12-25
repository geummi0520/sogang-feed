import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDebounced } from '../hooks/useDebounced';
import { ClockIcon, CloseIcon, SearchIcon } from './Icons';
import { addRecent, clearRecent, loadRecent, removeRecent } from '../utils/recentSearches';
import { useAuth } from '../context/AuthContext';

const MAX_Q = 100;

// 홈에서는 입력 후 300ms 뒤 URL의 q를 바꿔 검색(F-05). 다른 화면에서는 Enter로 홈 검색으로 이동.
// 검색창을 탭하면(입력 전) 아래에 관심 키워드 칩을 보여주고, 칩을 누르면 그 단어로 검색한다.
export default function SearchBar({ open, onOpenChange }) {
  const { status, me } = useAuth();
  const keywords = status === 'user' ? me?.keywords ?? [] : [];
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const [recent, setRecent] = useState(loadRecent);
  // 모바일은 입력 중에도 엔터 전까지 패널(관심 키워드·최근 검색어)을 유지, 데스크톱은 입력을 시작하면 숨김
  const mobile = useMobile();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const onHome = pathname === '/';
  const urlQ = onHome ? params.get('q') || '' : '';

  const [text, setText] = useState(urlQ);
  const debounced = useDebounced(text, 300);
  const pushed = useRef(urlQ);

  // 뒤로가기·화면 이동으로 URL의 q가 바뀐 경우에만 입력창을 맞춘다(입력 중인 공백은 건드리지 않음).
  // effect보다 먼저 맞춰야 아래 push가 옛 입력값으로 q를 지우지 않으므로 렌더 중에 처리한다.
  const [seenUrlQ, setSeenUrlQ] = useState(urlQ);
  if (urlQ !== seenUrlQ) {
    setSeenUrlQ(urlQ);
    if (urlQ !== pushed.current) {
      pushed.current = urlQ;
      setText(urlQ);
    }
  }

  function push(value) {
    const q = value.trim();
    if (q === pushed.current) return;
    pushed.current = q;
    const next = new URLSearchParams(onHome ? params : undefined);
    if (q) next.set('q', q);
    else next.delete('q');
    if (onHome) setParams(next, { replace: true });
    else navigate(`/?${next}`);
  }

  // 디바운스가 끝난 값(debounced === text)만 반영. 화면 전환 직후 남아 있던 이전 값으로 q를 지우지 않게 한다.
  useEffect(() => {
    if (onHome && debounced === text) push(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, text, onHome]);

  // 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target) && !e.target.closest?.('.header-back')) close();
    };
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 화면을 옮기면 닫는다
  useEffect(() => {
    onOpenChange(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // 열릴 때 다른 탭에서 바뀐 최근 검색어도 반영, 닫히면(헤더 뒤로 버튼 등) 키보드를 내리고 입력한 검색어를 최근 검색어에 남긴다
  const textRef = useRef(text);
  textRef.current = text;
  useEffect(() => {
    if (open) setRecent(loadRecent());
    else {
      inputRef.current?.blur();
      if (textRef.current.trim()) setRecent(addRecent(textRef.current));
    }
  }, [open]);

  function close() {
    onOpenChange(false);
  }

  // 관심 키워드·최근 검색어 칩을 누르면 그 단어로 검색
  function pickKeyword(word) {
    setText(word);
    push(word);
    setRecent(addRecent(word));
    close();
  }

  return (
    <div className="search-wrap" ref={wrapRef}>
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        push(text);
        setRecent(addRecent(text));
        close(); // 엔터(검색)를 누르면 패널을 닫고 모바일 키보드를 내린다
      }}
    >
      <SearchIcon className="search-icon" />
      <input
        type="search"
        value={text}
        maxLength={MAX_Q}
        enterKeyHint="search"
        placeholder="공지 검색"
        aria-label="공지 검색"
        ref={inputRef}
        onFocus={() => onOpenChange(true)}
        onChange={(e) => setText(e.target.value)}
      />
      {text && (
        <button
          type="button"
          className="search-clear"
          aria-label="검색어 지우기"
          onClick={() => {
            setText('');
            if (onHome) push('');
          }}
        >
          <CloseIcon />
        </button>
      )}
    </form>
      {open && (mobile || !text) && (
        <div className="search-panel">
          <div className="search-panel-head">
            <h2>관심 키워드</h2>
            {status === 'user' && <Link to="/me" onClick={close}>관리</Link>}
          </div>
          {keywords.length ? (
            <div className="search-panel-chips">
              {keywords.map((k) => (
                <button key={k} type="button" className="search-kw" onClick={() => pickKeyword(k)}>
                  {k}
                </button>
              ))}
            </div>
          ) : (
            <p className="search-panel-empty">관심 키워드를 등록하면 빠르게 검색할 수 있어요</p>
          )}
          {recent.length > 0 && (
            <>
              <div className="search-panel-head search-panel-head-recent">
                <h2>최근 검색어</h2>
                <button type="button" onClick={() => setRecent(clearRecent())}>전체 삭제</button>
              </div>
              <ul className="search-recent">
                {recent.map((r) => (
                  <li key={r}>
                    <button type="button" className="search-recent-word" onClick={() => pickKeyword(r)}>
                      <ClockIcon width={20} height={20} />
                      <span>{r}</span>
                    </button>
                    <button type="button" className="search-recent-del" aria-label={`최근 검색어 삭제: ${r}`} onClick={() => setRecent(removeRecent(r))}>
                      <CloseIcon width={18} height={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function useMobile() {
  const query = '(max-width: 767px)';
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}
