import { useEffect, useRef } from 'react';

export default function PromptDialog({ model }) {
  const { prompt, selection } = model.state;
  const { actions } = model;
  const dialog = useRef(null);
  const textarea = useRef(null);
  useEffect(() => {
    if (prompt.isOpen && !dialog.current.open) dialog.current.showModal();
    else if (!prompt.isOpen && dialog.current.open) dialog.current.close();
  }, [prompt.isOpen]);
  async function copy() {
    let copyMessage = '복사했어요.';
    try { await navigator.clipboard.writeText(prompt.text); }
    catch { textarea.current?.select(); copyMessage = '내용을 선택했어요. Ctrl+C로 복사해 주세요.'; }
    actions.updatePrompt({ copyMessage });
  }
  return <dialog ref={dialog} className="kd-dialog" aria-labelledby="prompt-heading"
    onClose={() => { if (prompt.isOpen) actions.closePrompt(); }}>
    <div className="kd-dialog-heading">
      <h2 id="prompt-heading">키워드로 만든 표지 프롬프트</h2>
      <button aria-label="프롬프트 닫기" onClick={actions.closePrompt}>×</button>
    </div>
    <div className="kd-dialog-body">
      <p>{selection.items.map(item => item.word).join(' · ')}</p>
      <label className="kd-sr" htmlFor="cover-prompt">수정 가능한 표지 프롬프트</label>
      <textarea ref={textarea} id="cover-prompt" value={prompt.text}
        onChange={event => actions.updatePrompt({ text: event.target.value })} />
      <p role="status">{prompt.copyMessage}</p>
    </div>
    <div className="kd-dialog-footer">
      <button className="kd-button secondary" onClick={copy}>복사</button>
      <button className="kd-button" onClick={actions.startGenerator}>AI 표지 생성으로 이어가기 →</button>
    </div>
  </dialog>;
}
