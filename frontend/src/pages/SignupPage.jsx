// 위치: src/pages/SignupPage.jsx
// 역할: 회원가입 (POST /users). 아이디는 입력과 동시에 중복 확인(GET /users/exists, 400ms 디바운스)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useFetch } from '../api/useFetch';
import GenrePicker from '../components/GenrePicker';
import '../styles/LoginPage.css';
import '../styles/Account.css';

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
const ID_PATTERN = /^[a-zA-Z0-9_]{4,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 서버 오류 details의 키(소문자) → 화면 입력칸 이름
const DETAIL_FIELD = { id: 'id', password: 'password', usernm: 'userNm', email: 'email', genres: 'genres', apikey: 'apiKey' };

export default function SignupPage() {
  const navigate = useNavigate();
  const { request: fetchGenres } = useFetch();
  const { request: signup, loading } = useFetch();

  const [genres, setGenres] = useState([]);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [userNm, setUserNm] = useState('');
  const [email, setEmail] = useState('');
  const [selectedGenres, setSelectedGenres] = useState(['', '', '']);
  const [apiKey, setApiKey] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  // 중복 확인 결과. 어떤 아이디에 대한 결과인지 함께 저장해서, 입력이 바뀌면 옛 결과를 쓰지 않음
  const [idCheck, setIdCheck] = useState({ id: '', available: null });

  useEffect(() => {
    fetchGenres('/genre').then(setGenres).catch(() => setFormError('장르 목록을 불러오지 못했어요.'));
  }, [fetchGenres]);

  // 아이디 중복 확인: 입력이 400ms 멈추면 요청. 그 전에 다시 입력하면 이전 타이머·요청 취소
  useEffect(() => {
    if (!ID_PATTERN.test(userId)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/users/exists?ID=${encodeURIComponent(userId)}`, { signal: controller.signal });
        if (!res.ok) throw new Error('check failed');
        const data = await res.json();
        setIdCheck({ id: userId, available: data.AVAILABLE });
      } catch (err) {
        if (err.name !== 'AbortError') setIdCheck({ id: userId, available: 'error' });
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [userId]);

  const idHint = (() => {
    if (errors.id) return { cls: 'error', text: errors.id };
    if (!userId) return { cls: '', text: '영문·숫자·_ 4~20자' };
    if (!ID_PATTERN.test(userId)) return { cls: 'error', text: '영문·숫자·_ 4~20자로 입력하세요.' };
    if (idCheck.id !== userId) return { cls: '', text: '확인 중…' };
    if (idCheck.available === true) return { cls: 'ok', text: '사용할 수 있는 아이디예요.' };
    if (idCheck.available === false) return { cls: 'error', text: '이미 사용 중인 아이디예요.' };
    return { cls: 'error', text: '중복 확인에 실패했어요. 서버가 켜져 있는지 확인하세요.' };
  })();

  const clearError = (name) => setErrors((prev) => ({ ...prev, [name]: undefined }));

  const validate = () => {
    const next = {};
    if (!ID_PATTERN.test(userId)) next.id = '영문·숫자·_ 4~20자로 입력하세요.';
    else if (idCheck.id === userId && idCheck.available === false) next.id = '이미 사용 중인 아이디예요.';
    if (password.length < 8 || password.length > 64) next.password = '비밀번호는 8~64자입니다.';
    if (password !== passwordConfirm) next.passwordConfirm = '비밀번호가 서로 달라요.';
    if (!userNm.trim()) next.userNm = '이름을 입력하세요.';
    if (!EMAIL_PATTERN.test(email.trim())) next.email = '이메일 형식이 올바르지 않아요.';
    if (selectedGenres.some((g) => g === '')) next.genres = '주요 장르 3개를 모두 골라 주세요.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      await signup('/users', {
        method: 'POST',
        body: {
          ID: userId,
          PASSWORD: password,
          USER_NM: userNm.trim(),
          EMAIL: email.trim(),
          GENRES: selectedGenres,
          ...(apiKey.trim() ? { API_KEY: apiKey.trim() } : {}),   // 선택 항목: 비어 있으면 보내지 않음
        },
      });
      navigate('/login', { replace: true, state: { signupId: userId } });
    } catch (err) {
      if (err.code === 'DUPLICATE_ID') setErrors({ id: err.message });
      else if (err.code === 'DUPLICATE_EMAIL') setErrors({ email: err.message });
      else if (err.code === 'VALIDATION_ERROR' && err.details) {
        const mapped = {};
        Object.entries(err.details).forEach(([key, msg]) => { mapped[DETAIL_FIELD[key] ?? key] = msg; });
        setErrors(mapped);
      } else setFormError(err.message || '회원가입에 실패했어요.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card account-card">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <h1 className="login-title">회원가입</h1>
          <p className="login-desc">북커버 AI에 오신 것을 환영해요.</p>

          <label className="login-label" htmlFor="signup-id">아이디</label>
          <input id="signup-id" className="login-input" value={userId} autoComplete="username"
            onChange={(e) => { setUserId(e.target.value.trim()); clearError('id'); }}
            aria-invalid={idHint.cls === 'error'} aria-describedby="signup-id-hint" />
          <p id="signup-id-hint" className={`account-hint ${idHint.cls}`} aria-live="polite">{idHint.text}</p>

          <label className="login-label" htmlFor="signup-password">비밀번호</label>
          <input id="signup-password" type="password" className="login-input" value={password}
            autoComplete="new-password" placeholder="8~64자"
            onChange={(e) => { setPassword(e.target.value); clearError('password'); }}
            aria-invalid={Boolean(errors.password)} />
          {errors.password && <p className="account-hint error">{errors.password}</p>}

          <label className="login-label" htmlFor="signup-password2">비밀번호 확인</label>
          <input id="signup-password2" type="password" className="login-input" value={passwordConfirm}
            autoComplete="new-password"
            onChange={(e) => { setPasswordConfirm(e.target.value); clearError('passwordConfirm'); }}
            aria-invalid={Boolean(errors.passwordConfirm)} />
          {errors.passwordConfirm && <p className="account-hint error">{errors.passwordConfirm}</p>}

          <label className="login-label" htmlFor="signup-name">이름 (작가명)</label>
          <input id="signup-name" className="login-input" value={userNm} maxLength={50} autoComplete="nickname"
            onChange={(e) => { setUserNm(e.target.value); clearError('userNm'); }}
            aria-invalid={Boolean(errors.userNm)} />
          {errors.userNm && <p className="account-hint error">{errors.userNm}</p>}

          <label className="login-label" htmlFor="signup-email">이메일</label>
          <input id="signup-email" type="email" className="login-input" value={email} autoComplete="email"
            placeholder="비밀번호를 잊었을 때 인증코드를 받을 주소"
            onChange={(e) => { setEmail(e.target.value); clearError('email'); }}
            aria-invalid={Boolean(errors.email)} />
          {errors.email && <p className="account-hint error">{errors.email}</p>}

          <span className="login-label">주요 장르 3개</span>
          <GenrePicker genres={genres} value={selectedGenres} idPrefix="signup-genre" invalid={Boolean(errors.genres)}
            onChange={(next) => { setSelectedGenres(next); clearError('genres'); }} />
          {errors.genres && <p className="account-hint error">{errors.genres}</p>}

          <label className="login-label" htmlFor="signup-apikey">
            OpenAI API Key <span className="account-optional">(선택)</span>
          </label>
          <input id="signup-apikey" type="password" className="login-input" value={apiKey} autoComplete="off"
            onChange={(e) => { setApiKey(e.target.value); clearError('apiKey'); }}
            aria-invalid={Boolean(errors.apiKey)} />
          <p className={`account-hint ${errors.apiKey ? 'error' : ''}`}>
            {errors.apiKey ?? '등록하면 표지 생성 창에 자동으로 채워져요. 서버에 암호화해서 저장하고, 나중에 마이페이지에서 바꿀 수 있어요.'}
          </p>

          {formError && <p className="login-error" role="alert">{formError}</p>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? '가입 중…' : '가입하기'}
          </button>
          <div className="login-links">
            <span>이미 계정이 있나요?</span>
            <button type="button" onClick={() => navigate('/login')}>로그인</button>
          </div>
        </form>
      </div>
    </div>
  );
}
