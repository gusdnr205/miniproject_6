
export default function SelectedKeywords({ model }) {
  const { selection } = model.state;
  const { actions } = model;
  return <>
    <div className="kd-selected-heading">
      <span>선택한 키워드 <b>{selection.items.length} / 5</b></span>
      <button disabled={!selection.items.length} onClick={actions.clearKeywords}>비우기</button>
    </div>
    <div className="kd-chips">
      {selection.items.map(item => <span key={item.word} title={`${item.month} · ${item.rank}위`}>
        {item.word}
        <button onClick={() => actions.removeKeyword(item)} aria-label={`${item.word} 제거`}>×</button>
      </span>)}
      {!selection.items.length && <p>키워드를 골라 담아주세요.</p>}
    </div>
  </>;
}
