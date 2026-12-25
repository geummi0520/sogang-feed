// 목록 카드 머리의 탭(F-04): 로그인하면 [내 피드 | 전체 공지], 비로그인이면 전체 공지만.
export default function FeedTabs({ feed, onFeed, loggedIn, searching }) {
  const allLabel = searching ? '전체 검색' : '전체 공지';
  const tabs = loggedIn
    ? [{ value: 'subscribed', label: '내 피드' }, { value: 'all', label: allLabel }]
    : [{ value: 'all', label: allLabel }];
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
