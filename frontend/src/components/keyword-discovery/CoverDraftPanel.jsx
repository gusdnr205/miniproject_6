import SelectedKeywords from './SelectedKeywords';
import CoverBookFields from './CoverBookFields';
import GeneratedCover from './GeneratedCover';

export default function CoverDraftPanel({ model }) {
  const { selection } = model.state;
  const { actions } = model;
  return <aside className="kd-panel kd-selection" aria-labelledby="my-cover-heading">
    <p className="kd-eyebrow">MY COVER KEYWORDS</p>
    <h2 id="my-cover-heading">내 표지에 담을 말</h2>
    <p className="kd-caption">내 책의 내용과 관심 키워드를 연결해 보세요.</p>
    <SelectedKeywords model={model} />
    <CoverBookFields model={model} />
    {selection.notice && <p className="kd-notice" role="status">{selection.notice}</p>}
    <button className="kd-button" disabled={!selection.items.length} onClick={actions.openPrompt}>
      표지 프롬프트 만들기 ↗
    </button>
    <GeneratedCover model={model} />
    <p className="kd-note">YES24 베스트셀러는 둘러보기용입니다. 선택한 정보나루 키워드와 직접 입력한 내 책의 내용만 표지 생성에 사용합니다.</p>
  </aside>;
}
