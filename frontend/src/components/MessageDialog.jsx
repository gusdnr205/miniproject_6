// 공통 알림창 (window.alert / confirm 대신 사용)
// - onConfirm 없으면: [확인] 버튼 하나 (alert 역할)
// - onConfirm 있으면: [취소] [확인] 두 개 (confirm 역할)
// - message: 큰 글씨(제목), description: 작은 설명(선택)
// 모양은 DeleteBookDialog와 같은 CSS를 씀 (알림은 가운데 정렬)
import { useEffect, useId, useRef } from 'react';
import '../styles/BookDelete.css';

export default function MessageDialog({ message, description, confirmText = '확인', onClose, onConfirm }) {
  const dialog = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const element = dialog.current;
    element.showModal(); // 화면 위에 띄우고 뒤는 못 누르게
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      // 버튼 하나(알림)일 때만 가운데 정렬 클래스를 추가
      className={`delete-book-dialog${onConfirm ? '' : ' message-dialog-center'}`}
      aria-labelledby={headingId}
      onCancel={onClose}
    >
      <h2 id={headingId}>{message}</h2>
      {description && <p>{description}</p>}
      <div className="delete-book-actions">
        {onConfirm && <button type="button" onClick={onClose}>취소</button>}
        <button type="button" className={onConfirm ? 'delete-book-confirm' : undefined}
          onClick={onConfirm ?? onClose} autoFocus>
          {confirmText}
        </button>
      </div>
    </dialog>
  );
}