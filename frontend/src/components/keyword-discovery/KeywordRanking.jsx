import { useRemoteResource } from '../../hooks/useRemoteResource';
import KeywordCard from './KeywordCard';
import ResourceState from './ResourceState';

export default function KeywordRanking({ model }) {
  const { filters } = model.state;
  const { actions } = model;
  const resource = useRemoteResource(`/api/insights/keywords?month=${encodeURIComponent(filters.month)}`);
  const items = resource.data?.items ?? [];
  const ranked = items.filter(item => item.word.includes(filters.query.trim()));
  if (filters.sort === 'name') ranked.sort((a, b) => a.word.localeCompare(b.word, 'ko'));
  const maxWeight = items[0]?.weight || 0;

  return <section className="kd-panel" aria-labelledby="keywords-heading">
    <div className="kd-section-heading">
      <div><h2 id="keywords-heading">이달의 키워드 순위</h2><p>내 책의 정보를 입력하고 키워드를 누르면 프롬프트가 열려요.</p></div>
      <label className="kd-sort"><span className="kd-sr">키워드 정렬</span>
        <select value={filters.sort} onChange={event => actions.updateFilters({ sort: event.target.value })}>
          <option value="rank">가중치 높은 순</option><option value="name">가나다순</option>
        </select>
      </label>
    </div>
    <ResourceState resource={resource}>
      <p className="kd-caption">{filters.month} · {items.length}개 중 {ranked.length}개 키워드</p>
      <div className="kd-word-grid">
        {ranked.slice(0, filters.limit).map(item => <KeywordCard model={model} key={item.word} keyword={{ ...item,
          month: resource.data.month, relativeWeight: maxWeight ? item.weight / maxWeight * 100 : 0 }} />)}
        {!ranked.length && <p className="kd-state">표시할 키워드가 없어요. 다른 검색어나 기준월을 선택해 주세요.</p>}
      </div>
      {ranked.length > filters.limit && <button className="kd-more" onClick={actions.showMore}>
        키워드 더 보기 ({Math.min(filters.limit, ranked.length)} / {ranked.length}) ↓
      </button>}
    </ResourceState>
    <p className="kd-note">월별 대출 급상승 도서의 소개·서평에서 추출한 TF-IDF 키워드입니다. 가중치는 CTR·판매 효과를 뜻하지 않아요.</p>
    <a className="kd-source-link" href="https://data4library.kr/thema/monthlyKeywords" target="_blank" rel="noreferrer">출처: 도서관 정보나루 ↗</a>
  </section>;
}
