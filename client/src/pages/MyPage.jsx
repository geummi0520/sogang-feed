import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarkContext";
import { fetchBookmarks } from "../services/api";
import NoticeCard from "../components/NoticeCard";
import {
  ChevronDown,
  CloseIcon,
  StarIcon,
  UserIcon,
} from "../components/Icons";
import { useSources } from "../hooks/useSources";
import { sourceMeta } from "../utils/sourceMeta";
import { formatDate, formatKstShort } from "../utils/format";

// 북마크 목록(최근 저장 순). 별을 눌러 해제해도 목록에서 바로 지우지 않고 흐리게 남겨 둔다(다시 누르면 복구).
function useBookmarkList() {
  const [state, setState] = useState({
    status: "loading",
    items: [],
    total: 0,
    page: 0,
    hasMore: false,
    error: null,
    more: "idle",
  });

  const load = useCallback(async (page) => {
    setState((s) =>
      page === 1
        ? { ...s, status: "loading", error: null }
        : { ...s, more: "loading" }
    );
    try {
      const r = await fetchBookmarks(page);
      setState((s) => ({
        status: "ready",
        items:
          page === 1
            ? r.items
            : [
                ...s.items,
                ...r.items.filter((n) => !s.items.some((x) => x.id === n.id)),
              ],
        total: r.total,
        page: r.page,
        hasMore: r.hasMore,
        error: null,
        more: "idle",
      }));
    } catch (e) {
      setState((s) =>
        page === 1
          ? { ...s, status: "error", error: e.message }
          : { ...s, more: "error" }
      );
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);
  return {
    ...state,
    reload: () => load(1),
    loadMore: () => load(state.page + 1),
  };
}

// F-04 구독 게시판: 누를 때마다 바로 저장(먼저 화면에 반영, 실패하면 되돌림)
function SubscriptionSection() {
  const { me, saveSubscriptions } = useAuth();
  const { sources, status } = useSources();
  const { notify } = useBookmarks();
  const [draft, setDraft] = useState(me.subscriptions);
  const [saving, setSaving] = useState(false);
  const active = new Set(sources.map((s) => s.id));
  // 구독했지만 지금은 수집하지 않는(비활성) 게시판은 상태만 보여주고 해제만 가능
  const inactive = draft.filter((id) => status === "ready" && !active.has(id));

  // 빠르게 여러 번 눌러도 요청을 순서대로 보내고, 마지막 요청의 결과만 화면에 반영한다
  const chain = useRef(Promise.resolve());
  const seq = useRef(0);
  const confirmed = useRef(me.subscriptions); // 서버에 저장된 마지막 값(실패 시 되돌릴 기준)
  function save(next) {
    const mySeq = ++seq.current;
    setDraft(next);
    setSaving(true);
    const body = next.filter((id) => active.has(id));
    chain.current = chain.current.then(async () => {
      try {
        const saved = await saveSubscriptions(body);
        confirmed.current = saved;
        if (mySeq === seq.current) setDraft(saved);
      } catch (e) {
        if (mySeq === seq.current) setDraft(confirmed.current);
        notify("error", e.message);
      } finally {
        if (mySeq === seq.current) setSaving(false);
      }
    });
  }
  const toggle = (id) =>
    save(draft.includes(id) ? draft.filter((x) => x !== id) : [...draft, id]);
  const allOn =
    sources.length > 0 && sources.every((s) => draft.includes(s.id));

  return (
    <section className="card my-subs" aria-busy={saving}>
      <div className="card-head">
        <div>
          <h2>구독 게시판</h2>
          <p className="card-sub">
            구독한 게시판의 공지만 ‘내 피드’에 모아 보세요
          </p>
        </div>
        <span className="card-count is-primary">
          {draft.filter((id) => active.has(id)).length}개 구독
        </span>
      </div>
      {status === "loading" && <p className="side-empty">불러오는 중…</p>}
      {status === "error" && (
        <p className="side-empty">게시판 목록을 불러오지 못했어요.</p>
      )}
      <div className="sub-chips">
        {sources.map((s) => {
          const on = draft.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className={`sub-chip${on ? " is-on" : ""}`}
              aria-pressed={on}
              onClick={() => toggle(s.id)}
              title={s.name}
            >
              <span aria-hidden="true">{on ? "✓" : "+"}</span>
              {sourceMeta(s.id, s.name).label}
            </button>
          );
        })}
        {inactive.map((id) => (
          <button
            key={id}
            type="button"
            className="sub-chip is-inactive"
            onClick={() => toggle(id)}
            title="지금은 수집하지 않는 게시판이에요. 눌러서 구독 해제"
          >
            {sourceMeta(id).label} · 수집 중지
          </button>
        ))}
      </div>
      {sources.length > 0 && (
        <div className="sub-actions">
          <button
            type="button"
            className="link-btn"
            onClick={() => save(allOn ? [] : sources.map((s) => s.id))}
          >
            {allOn ? "모두 해제" : "모두 구독"}
          </button>
        </div>
      )}
    </section>
  );
}

// F-09 관심 키워드: 서버와 같은 규칙으로 먼저 안내하고, 최종 검증·정규화는 서버가 한다
const MAX_KEYWORDS = 10;
const KEYWORD_MAX_LEN = 30;
const normalizeKeyword = (k) =>
  k.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

function KeywordSection() {
  const { me, saveKeywords } = useAuth();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const keywords = me.keywords;
  // 홈 추천 안내의 "키워드 등록하기"(/me#keywords)로 들어오면 이 영역으로 이동하고 입력칸에 포커스
  const location = useLocation();
  const sectionRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    if (location.hash !== "#keywords") return;
    sectionRef.current?.scrollIntoView({ block: "start" });
    inputRef.current?.focus({ preventScroll: true });
  }, [location.hash]);

  async function save(next, onDone) {
    setSaving(true);
    setError("");
    try {
      await saveKeywords(next);
      onDone?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function add(e) {
    e.preventDefault();
    const k = normalizeKeyword(input);
    if (!k) return setError("키워드를 입력해 주세요.");
    if ([...k].length > KEYWORD_MAX_LEN)
      return setError(`키워드는 ${KEYWORD_MAX_LEN}자 이하로 입력해 주세요.`);
    if (keywords.includes(k)) return setError("이미 등록한 키워드예요.");
    if (keywords.length >= MAX_KEYWORDS)
      return setError(
        `관심 키워드는 최대 ${MAX_KEYWORDS}개까지 등록할 수 있어요.`
      );
    save([...keywords, k], () => setInput(""));
  }

  return (
    <section
      ref={sectionRef}
      id="keywords"
      className="card my-keywords"
      aria-busy={saving}
    >
      <div className="card-head">
        <div>
          <h2>관심 키워드</h2>
          <p className="card-sub">제목에 키워드가 있으면 목록에서 강조해요</p>
        </div>
        <span className="card-count">
          {keywords.length} / {MAX_KEYWORDS}
        </span>
      </div>
      {keywords.length > 0 ? (
        <ul className="kw-chips">
          {keywords.map((k) => (
            <li key={k} className="kw-chip">
              {k}
              <button
                type="button"
                onClick={() => save(keywords.filter((x) => x !== k))}
                disabled={saving}
                aria-label={`${k} 삭제`}
              >
                <CloseIcon width={16} height={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="side-empty kw-empty">
          아직 등록한 키워드가 없어요. 예: 장학, 인턴, 수강신청
        </p>
      )}
      <form className="kw-form" onSubmit={add}>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError("");
          }}
          placeholder="키워드 입력 (예: 인턴)"
          maxLength={KEYWORD_MAX_LEN + 10}
          aria-label="관심 키워드"
          aria-invalid={Boolean(error)}
          disabled={keywords.length >= MAX_KEYWORDS}
        />
        <button
          type="submit"
          className="btn btn-dark"
          disabled={saving || keywords.length >= MAX_KEYWORDS}
        >
          추가
        </button>
      </form>
      {error && (
        <p className="form-error kw-error" role="alert">
          {error}
        </p>
      )}
      {keywords.length > 0 && (
        <div className="sub-actions">
          <button
            type="button"
            className="link-btn"
            disabled={saving}
            onClick={() => {
              if (window.confirm(`관심 키워드 ${keywords.length}개를 모두 삭제할까요?`)) save([]);
            }}
          >
            전체 삭제
          </button>
        </div>
      )}
    </section>
  );
}

function BookmarkSection() {
  const list = useBookmarkList();
  const { isBookmarked } = useBookmarks();
  const removedHere = list.items.filter((n) => !isBookmarked(n)).length;
  const count = Math.max(0, list.total - removedHere);

  return (
    <section className="card list-card my-bookmarks">
      <div className="card-head">
        <div>
          <h2>북마크</h2>
          <p className="card-sub">최근 저장한 순으로 보여요</p>
        </div>
        <span className="card-count">
          {list.status === "ready" ? `${count}건` : ""}
        </span>
      </div>

      {list.status === "loading" && <p className="side-empty">불러오는 중…</p>}
      {list.status === "error" && (
        <div className="state-box">
          <p className="state-title">북마크를 불러오지 못했어요</p>
          <p className="state-desc">{list.error}</p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={list.reload}
          >
            다시 시도
          </button>
        </div>
      )}
      {list.status === "ready" && list.items.length === 0 && (
        <div className="state-box">
          <span className="state-icon">
            <StarIcon width={26} height={26} />
          </span>
          <p className="state-title">아직 북마크한 공지가 없어요</p>
          <p className="state-desc">
            공지 옆의 별을 누르면 여기에 모아 둘 수 있어요.
          </p>
          {/* 홈의 예전 스크롤 위치로 복원하지 않고 맨 위에서 시작(헤더 로고와 같은 방식) */}
          <Link to="/" state={{ fresh: true }} className="btn btn-primary">
            공지 보러 가기
          </Link>
        </div>
      )}
      {list.status === "ready" && list.items.length > 0 && (
        <>
          <ul className="notice-items">
            {list.items.map((n) => (
              <NoticeCard
                key={n.id}
                notice={n}
                extra={`${formatKstShort(n.savedAt).split(" ")[0]} 저장`}
              />
            ))}
          </ul>
          {list.hasMore && (
            <button
              type="button"
              className="more-btn"
              onClick={list.loadMore}
              disabled={list.more === "loading"}
            >
              {list.more === "loading" ? (
                "불러오는 중…"
              ) : (
                <>
                  더 보기{" "}
                  <span className="more-count">
                    {list.items.length} / {list.total}
                  </span>
                  <ChevronDown width={18} height={18} />
                </>
              )}
            </button>
          )}
        </>
      )}
    </section>
  );
}

// 마이페이지: 계정 정보·로그아웃·구독 게시판·관심 키워드·북마크
export default function MyPage() {
  const { status, me, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  if (status === "loading")
    return <main className="page narrow" aria-busy="true" />;
  // 로그아웃 직후에는 홈으로, 처음부터 비로그인이면 로그인 화면으로
  if (status === "guest")
    return busy ? (
      <Navigate to="/" replace />
    ) : (
      <Navigate to="/login" replace state={{ from: "/me" }} />
    );

  async function onLogout() {
    setBusy(true);
    await logout().catch(() => {});
  }

  return (
    <main className="page mypage">
      <nav className="breadcrumb hide-mobile" aria-label="위치">
        <Link to="/">홈</Link> › 마이페이지
      </nav>
      <div className="my-head">
        <h1 className="hide-mobile">마이페이지</h1>
        <div className="my-account">
          <span className="my-avatar">
            <UserIcon width={26} height={26} />
          </span>
          <div>
            <p className="my-name">{me.username}</p>
            <p className="my-joined">
              가입{" "}
              {formatDate(
                new Date(me.createdAt).toLocaleDateString("sv-SE", {
                  timeZone: "Asia/Seoul",
                })
              )}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-text my-logout"
            onClick={onLogout}
            disabled={busy}
          >
            {busy ? "로그아웃 중…" : "로그아웃"}
          </button>
        </div>
      </div>
      <div className="my-grid">
        <div className="my-col">
          <SubscriptionSection />
          <KeywordSection />
        </div>
        <BookmarkSection />
      </div>
    </main>
  );
}
