
export default function KeywordCard({ keyword, model }) {
  const { selection } = model.state;
  const { actions } = model;
  const picked = selection.items.some(item => item.word === keyword.word);
  return <article className={`kd-word ${picked ? 'picked' : ''}`}>
    <p className="kd-rank">{String(keyword.rank).padStart(2, '0')}위</p>
    <button className="kd-word-button" onClick={() => actions.selectKeyword(keyword)}
      aria-label={`${keyword.word} 선택하고 프롬프트 생성`}>
      {keyword.word}<span aria-hidden="true">↗</span>
    </button>
    <p>가중치 <strong>{keyword.weight.toFixed(2)}</strong></p>
    <div className="kd-meter" aria-hidden="true"><span style={{ width: `${keyword.relativeWeight}%` }} /></div>
    {/* <button className="kd-related-button" onClick={() => actions.showRelated(keyword)}>
      관련 도서 보기 →
    </button> */}
  </article>;
}
