import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useDebounced } from '../hooks/useDebounced';
import { CloseIcon, SearchIcon } from './Icons';

const MAX_Q = 100;

// 홈에서는 입력 후 300ms 뒤 URL의 q를 바꿔 검색(F-05). 다른 화면에서는 Enter로 홈 검색으로 이동.
export default function SearchBar() {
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

  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        push(text);
      }}
    >
      <SearchIcon className="search-icon" />
      <input
        type="search"
        value={text}
        maxLength={MAX_Q}
        placeholder="공지 검색"
        aria-label="공지 검색"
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
  );
}
