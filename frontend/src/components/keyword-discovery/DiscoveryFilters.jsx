
export default function DiscoveryFilters({ model }) {
  const { filters } = model.state;
  const { actions } = model;
  const update = actions.updateFilters;
  return <>
    <form className="kd-filter" onSubmit={event => { event.preventDefault(); actions.applyFilters(); }}>
      <label>순위 내 키워드 검색
        <input type="search" value={filters.query} placeholder="예: 성장, 기억"
          onChange={event => update({ query: event.target.value, limit: 20 })} />
      </label>
      <label>기준월
        <input type="month" required min="2020-01" max={filters.latest} value={filters.monthInput}
          onChange={event => update({ monthInput: event.target.value })} />
      </label>
      <button className="kd-button" type="submit">순위 보기 →</button>
    </form>
    <div className="kd-filter-note">
      <span>{filters.month} · 도서관 정보나루 · 가중치 기준 순위</span>
      <button onClick={actions.resetFilters}>조건 초기화</button>
    </div>
  </>;
}
