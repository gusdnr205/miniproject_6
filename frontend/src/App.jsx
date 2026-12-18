import { Outlet, Route, Routes, useNavigate, useLocation, Navigate } from 'react-router';
import Footer from './components/Footer';
import Header from './components/Header';
import LoginPage from './pages/LoginPage';
import BookListPage from './pages/BookListPage';
import BookDetailPage from './pages/BookDetailPage';
import BookNewPage from './pages/BookNewPage';
import BookEditPage from './pages/BookEditPage';
import KeywordDiscoveryPage from './pages/KeywordDiscoveryPage';
import OfflineBanner from './components/OfflineBanner';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import MyPage from './pages/MyPage';

function BookLayout() {
  return (
    <>
      <Header />
      <OfflineBanner />
      <div className="book-layout-content"><Outlet /></div>
      <Footer />
    </>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  // 로그인 성공 시 브라우저 기록의 현재 항목을 도서 목록으로 교체한다.
  // 팀 공통 로그인 흐름에 표지 등록 초안 이어가기 결합.
  const loginPage = <LoginPage onLogin={() => navigate(
    location.state?.returnTo === '/books/new' ? '/books/new' : '/books',
    { replace: true, state: { coverDraft: location.state?.coverDraft } },
  )} />;

  return (
    <Routes>
      <Route path="/" element={loginPage} />
      <Route path="/login" element={loginPage} />
      {/* 로그인 전 화면: 헤더·푸터 없이 */}
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      {/* 마이페이지: 도서 화면과 같은 레이아웃(헤더·푸터) */}
      <Route path="/mypage" element={<BookLayout />}>
        <Route index element={<MyPage />} />
      </Route>
      <Route path="/books" element={<BookLayout />}>
        <Route index element={<BookListPage />} />
        <Route path="new" element={<BookNewPage />} />
        <Route path="keywords" element={<KeywordDiscoveryPage />} />
        <Route path=":id" element={<BookDetailPage />} />
        <Route path=":id/edit" element={<BookEditPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/books" replace />} />   
    </Routes>
  );
  // 설정되지 않은 그 외 path는 /books로 리디렉팅
}
