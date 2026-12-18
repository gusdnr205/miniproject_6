// 위치: src/components/OfflineBanner.jsx
// 역할: 서버에 연결되지 않아 저장해 둔 도서를 보여주는 중일 때 화면 위쪽에 안내 띠를 띄운다.
import { useEffect, useState } from 'react';

export default function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const on = () => setOffline(true);
    const off = () => setOffline(false);
    window.addEventListener('offline-cache-used', on);
    window.addEventListener('api-online', off);
    window.addEventListener('online', off);
    return () => {
      window.removeEventListener('offline-cache-used', on);
      window.removeEventListener('api-online', off);
      window.removeEventListener('online', off);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      style={{
        background: '#fff4d6',
        color: '#6b4e00',
        padding: '8px 16px',
        textAlign: 'center',
        fontSize: '14px',
      }}
    >
      오프라인 상태예요. 마지막으로 저장해 둔 도서를 보여주고 있어요. (등록·수정·삭제는 연결 후 가능)
    </div>
  );
}
