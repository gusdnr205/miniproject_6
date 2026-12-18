// 위치: src/components/Header.jsx
// 역할: 모든 페이지 상단에 들어가는 네비게이션 (로고, 메뉴, 로그인 유저 정보, 로그아웃)
// 사용법: 어느 페이지에서나 <Header /> 만 쓰면 됨 (props 필요 없음)

import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { clearCache } from '../api/offlineCache';
import './Header.css';

// 로그인할 때 LoginPage가 localStorage에 저장해 둔 정보를 꺼냄
// 저장된 게 없거나 형식이 깨져 있으면 null (= 로그인 안 한 상태)
function getLoginUser() {
  try {
    const saved = localStorage.getItem('loginUser'); // 예: '{"id":"admin","userNm":"관리자"}'
    return saved ? JSON.parse(saved) : null; // 글자를 객체로 바꿈
  } catch {
    return null;
  }
}

export default function Header() {
  const navigate = useNavigate(); // 주소를 바꿔 화면을 이동시키는 함수
  const { pathname } = useLocation(); // 지금 주소 (예: '/books', '/books/new')
  const [loginUser, setLoginUser] = useState(getLoginUser); // 화면이 처음 뜰 때 로그인 정보를 읽음

  // 마이페이지에서 이름을 바꾸면 'login-user-changed' 신호가 옴 → 다시 읽어서 헤더 이름 갱신
  useEffect(() => {
    const refresh = () => setLoginUser(getLoginUser());
    window.addEventListener('login-user-changed', refresh);
    return () => window.removeEventListener('login-user-changed', refresh);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('loginUser'); // 저장된 로그인 정보 삭제
    localStorage.removeItem('token'); // 로그인 토큰(JWT) 삭제
    clearCache(); // 오프라인용으로 저장해 둔 도서도 삭제(다른 사용자와 섞이지 않게)  
    navigate('/login', { replace: true }); // 로그인 화면으로 이동 (뒤로가기로 못 돌아오게 교체)
  };

  // 도서 목록으로 이동 + 검색 필터 리셋 신호 (같은 /books에 있어도 BookListPage가 알아챔)
  const goBookList = () => navigate('/books', { state: { resetFilter: Date.now() } });

  return (
    <header className="header">
      <div className="header-inner">
        <button type="button" className="header-logo" onClick={goBookList}>
          <span className="header-logo-icon">📖</span>
          북커버 AI
        </button>

        <nav className="header-nav">
          <button
            type="button"
            className={pathname === '/books' ? 'header-link active' : 'header-link'}
            onClick={goBookList}
          >
            도서 목록
          </button>
          <button
            type="button"
            className={pathname === '/books/new' ? 'header-link active' : 'header-link'}
            onClick={() => navigate('/books/new')}
          >
            도서 등록
          </button>

          <button type="button" className={pathname === '/books/keywords' ? 'header-link active' : 'header-link'}
            onClick={() => navigate('/books/keywords')}>키워드 탐색</button>

          <span className="header-divider" />

          {loginUser ? (
            <div className="header-user">
              {/* 이름을 누르면 마이페이지로 이동 */}
              <button
                type="button"
                className={pathname === '/mypage' ? 'header-user-name header-user-link active' : 'header-user-name header-user-link'}
                onClick={() => navigate('/mypage')}
                title="마이페이지"
              >
                {loginUser.userNm}
              </button>
              <button type="button" className="header-logout" onClick={handleLogout}>
                로그아웃
              </button>
            </div>
          ) : (
            <button type="button" className="header-logout" onClick={() => navigate('/login')}>
              로그인
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
