import { API_URL } from './config';

// 표지 이미지를 S3에 올리고 주소(URL)로 바꾼다.
// - 표지가 base64(data:image/...)일 때만 올린다. 이미 URL이거나 표지가 없으면 그대로 돌려준다.
// - 순서: 백엔드에 업로드 주소 요청 → 받은 주소로 S3에 직접 PUT → 조회 주소(imageUrl) 반환
// - 서버에 S3 설정이 없거나(503) 업로드가 실패하면 원래 base64를 그대로 돌려준다.
//   → 기존처럼 DB에 저장되므로 등록·수정 기능은 깨지지 않는다.
export async function uploadCoverIfNeeded(coverUrl) {
  if (typeof coverUrl !== 'string' || !coverUrl.startsWith('data:image/')) {
    return coverUrl;
  }

  try {
    // base64 문자열 → 파일(Blob)
    const blob = await (await fetch(coverUrl)).blob();
    const contentType = blob.type || 'image/png';

    // 1. 업로드 주소 발급 (로그인 필요)
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_URL}/covers/upload-url`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ contentType }),
    });
    if (!res.ok) return coverUrl;
    const { uploadUrl, imageUrl } = await res.json();
    if (!uploadUrl || !imageUrl) return coverUrl;

    // 2. S3에 직접 업로드 (Content-Type은 서명할 때와 같아야 함)
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: blob,
    });
    if (!put.ok) return coverUrl;

    return imageUrl;
  } catch {
    return coverUrl;
  }
}
