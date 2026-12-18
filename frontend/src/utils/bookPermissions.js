export function getLoginUserId() {
  try {
    return JSON.parse(localStorage.getItem('loginUser'))?.id ?? null;
  } catch {
    return null;
  }
}

export function isAdmin(userId) {
  try {
    const user = JSON.parse(localStorage.getItem('loginUser'));
    return Boolean(userId && user?.id === userId && user.role === 'ADMIN');
  } catch {
    return false;
  }
}

// 정서윤: 수정은 작성자 본인만 가능 (서버 BookService와 같은 규칙: 관리자도 남의 책 수정 불가)
export function canEditBook(userId, book) {
  return Boolean(userId && book?.AUTHOR_ID === userId);
}

export function canDeleteBook(userId, book) {
  // 로그인 응답의 DB 권한을 UI에 반영하고 실제 권한은 서버에서 다시 검사한다.
  // localStorage 기반 검사는 화면과 버튼을 제어하는 용도다.
  return Boolean(userId && book?.ID != null && (isAdmin(userId) || book.AUTHOR_ID === userId));
}
