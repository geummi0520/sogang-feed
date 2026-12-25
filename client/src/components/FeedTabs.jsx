// 목록 카드 머리의 탭(F-04, F-10): 로그인하면 [내 피드 | 추천 | 전체 공지], 비로그인이면 전체 공지만.
// 검색 중에는 검색 결과가 우선이라 추천 탭을 숨긴다(spec 5장).
export default function FeedTabs({ feed, onFeed, loggedIn, searching }) {
  const allTab = { value: 'all', label: searching ? '전체 검색' : '전체 공지' };
  const tabs = loggedIn
    ? [{ value: 'subscribed', label: '내 피드' }, ...(searching ? [] : [{ value: 'recommend', label: '추천' }]), allTab]
    : [allTab];
  return (
    <div className="feed-tabs" role="tablist" aria-label="피드">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={feed === t.value}
          className={feed === t.value ? 'is-active' : ''}
          onClick={() => onFeed(t.value)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
