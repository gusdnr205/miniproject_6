// 위치: src/pages/MyPage.jsx
// 역할: 마이페이지 – 내 정보 조회·수정, 비밀번호 변경, OpenAI API Key 등록·변경·삭제
// API: GET/PATCH /users/me, PUT/DELETE /users/me/api-key (모두 로그인 토큰 필요)
// 원문 API Key는 이 화면에서 다시 받지 않음 (서버가 마스킹 값만 줌)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useFetch } from '../api/useFetch';
import { clearCache } from '../api/offlineCache';
import GenrePicker from '../components/GenrePicker';
import MessageDialog from '../components/MessageDialog';
import '../styles/LoginPage.css';
import '../styles/Account.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_GENRES = ['', '', ''];

// 서버 오류 → 한 줄 안내
function errorText(err, fallback) {
  if (err.code === 'VALIDATION_ERROR') return Object.values(err.details ?? {})[0] ?? err.message;
  return err.message || fallback;
}

// 장르 미선택 계정(기존 계정)은 빈 칸 3개로 보여 줌
const genresOf = (me) => (me?.GENRES?.length === 3 ? me.GENRES : EMPTY_GENRES);

export default function MyPage() {
  const navigate = useNavigate();
  const { request: load } = useFetch();
  const { request: loadGenres } = useFetch();
  const { request: saveInfoRequest, loading: savingInfo } = useFetch();
  const { request: passwordRequest, loading: savingPassword } = useFetch();
  const { request: keyRequest, loading: savingKey } = useFetch();

  const [me, setMe] = useState(null);
  const [genres, setGenres] = useState([]);
  const [loadError, setLoadError] = useState('');

  const [userNm, setUserNm] = useState('');
  const [email, setEmail] = useState('');
  const [selectedGenres, setSelectedGenres] = useState(EMPTY_GENRES);
  const [infoMsg, setInfoMsg] = useState(null);       // { ok: boolean, text }

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordMsg, setPasswordMsg] = useState(null);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keyMsg, setKeyMsg] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const applyMe = (data) => {
    setMe(data);
    setUserNm(data.USER_NM ?? '');
    setEmail(data.EMAIL ?? '');
    setSelectedGenres(genresOf(data));
  };

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true });
      return;
    }
    Promise.all([load('/users/me'), loadGenres('/genre')])
      .then(([meData, genreData]) => {
        applyMe(meData);
        setGenres(genreData);
      })
      .catch((err) => {
        // 조회(GET)의 401은 useFetch가 처리하지 않으므로 여기서 로그아웃 → 로그인 화면
        if (err.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('loginUser');
          clearCache();
          navigate('/login', { replace: true });
          return;
        }
        setLoadError(err.message || '내 정보를 불러오지 못했어요.');
      });
  }, [load, loadGenres, navigate]);

  // ===== 기본 정보 수정: 바뀐 항목만 보냄 (PATCH) =====
  const saveInfo = async (e) => {
    e.preventDefault();
    setInfoMsg(null);
    const body = {};
    const name = userNm.trim();
    const mail = email.trim().toLowerCase();

    if (name !== me.USER_NM) {
      if (!name) return setInfoMsg({ ok: false, text: '이름은 비워 둘 수 없어요.' });
      body.USER_NM = name;
    }
    if (mail !== (me.EMAIL ?? '')) {
      if (!EMAIL_PATTERN.test(mail)) return setInfoMsg({ ok: false, text: '이메일 형식이 올바르지 않아요.' });
      body.EMAIL = mail;
    }
    if (JSON.stringify(selectedGenres) !== JSON.stringify(genresOf(me))) {
      if (selectedGenres.some((g) => g === '')) return setInfoMsg({ ok: false, text: '주요 장르 3개를 모두 골라 주세요.' });
      body.GENRES = selectedGenres;
    }
    if (Object.keys(body).length === 0) return setInfoMsg({ ok: true, text: '바뀐 내용이 없어요.' });

    try {
      const data = await saveInfoRequest('/users/me', { method: 'PATCH', body });
      applyMe(data);
      if (body.USER_NM) {
        // 헤더에 보이는 이름도 바꿈 (localStorage + 헤더에 알림)
        try {
          const saved = JSON.parse(localStorage.getItem('loginUser')) ?? {};
          localStorage.setItem('loginUser', JSON.stringify({ ...saved, userNm: data.USER_NM }));
        } catch { /* 저장된 형식이 깨져 있으면 무시 */ }
        window.dispatchEvent(new Event('login-user-changed'));
      }
      setInfoMsg({ ok: true, text: '저장했어요.' });
    } catch (err) {
      setInfoMsg({ ok: false, text: errorText(err, '저장하지 못했어요.') });
    }
  };

  // ===== 비밀번호 변경: 현재 + 새 비밀번호를 함께 보냄 =====
  const changePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (!currentPassword) return setPasswordMsg({ ok: false, text: '현재 비밀번호를 입력하세요.' });
    if (newPassword.length < 8 || newPassword.length > 64) return setPasswordMsg({ ok: false, text: '새 비밀번호는 8~64자입니다.' });
    if (newPassword !== newPasswordConfirm) return setPasswordMsg({ ok: false, text: '새 비밀번호가 서로 달라요.' });

    try {
      await passwordRequest('/users/me', {
        method: 'PATCH',
        body: { CURRENT_PASSWORD: currentPassword, NEW_PASSWORD: newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      setPasswordMsg({ ok: true, text: '비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 쓰세요.' });
    } catch (err) {
      setPasswordMsg({ ok: false, text: errorText(err, '비밀번호를 바꾸지 못했어요.') });
    }
  };

  // ===== API Key 등록·변경 / 삭제 =====
  const saveKey = async (e) => {
    e.preventDefault();
    setKeyMsg(null);
    if (!apiKeyInput.trim()) return setKeyMsg({ ok: false, text: 'API Key를 입력하세요.' });
    try {
      const data = await keyRequest('/users/me/api-key', { method: 'PUT', body: { API_KEY: apiKeyInput.trim() } });
      setMe(data);
      setApiKeyInput('');   // 입력칸에 원문을 남기지 않음
      setKeyMsg({ ok: true, text: '저장했어요. 표지 생성 창에 자동으로 채워져요.' });
    } catch (err) {
      setKeyMsg({ ok: false, text: errorText(err, 'API Key를 저장하지 못했어요.') });
    }
  };

  const deleteKey = async () => {
    setConfirmDelete(false);
    setKeyMsg(null);
    try {
      await keyRequest('/users/me/api-key', { method: 'DELETE' });
      setMe((prev) => ({ ...prev, HAS_API_KEY: false, API_KEY_MASKED: '', API_KEY_UPDATED_AT: null }));
      setKeyMsg({ ok: true, text: '삭제했어요. 표지를 만들 때 키를 직접 입력하면 돼요.' });
    } catch (err) {
      setKeyMsg({ ok: false, text: errorText(err, 'API Key를 삭제하지 못했어요.') });
    }
  };

  const message = (msg) =>
    msg && <p className={`account-hint ${msg.ok ? 'ok' : 'error'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>;

  if (loadError) return <div className="mypage"><p className="login-error" role="alert">{loadError}</p></div>;
  if (!me) return <div className="mypage"><p className="mypage-readonly">불러오는 중…</p></div>;

  return (
    <div className="mypage">
      <h1 className="mypage-title">마이페이지</h1>

      <form className="mypage-section" onSubmit={saveInfo} noValidate>
        <h2>기본 정보</h2>
        <span className="login-label">아이디</span>
        <p className="mypage-readonly">{me.ID}</p>

        <label className="login-label" htmlFor="mypage-name">이름 (작가명)</label>
        <input id="mypage-name" className="login-input" value={userNm} maxLength={50}
          onChange={(e) => setUserNm(e.target.value)} />

        <label className="login-label" htmlFor="mypage-email">이메일</label>
        <input id="mypage-email" type="email" className="login-input" value={email}
          placeholder={me.EMAIL ? '' : '비밀번호 찾기에 쓸 이메일을 등록하세요'}
          onChange={(e) => setEmail(e.target.value)} />

        <span className="login-label">주요 장르 3개</span>
        <GenrePicker genres={genres} value={selectedGenres} idPrefix="mypage-genre" onChange={setSelectedGenres} />

        {message(infoMsg)}
        <button type="submit" className="login-button" disabled={savingInfo}>
          {savingInfo ? '저장 중…' : '정보 저장'}
        </button>
      </form>

      <form className="mypage-section" onSubmit={changePassword} noValidate>
        <h2>비밀번호 변경</h2>
        {/* 비밀번호 관리자가 아이디를 알 수 있게 숨은 아이디 칸 */}
        <input type="text" value={me.ID} autoComplete="username" readOnly hidden />

        <label className="login-label" htmlFor="mypage-current">현재 비밀번호</label>
        <input id="mypage-current" type="password" className="login-input" value={currentPassword}
          autoComplete="current-password" onChange={(e) => setCurrentPassword(e.target.value)} />

        <label className="login-label" htmlFor="mypage-new">새 비밀번호</label>
        <input id="mypage-new" type="password" className="login-input" value={newPassword}
          autoComplete="new-password" placeholder="8~64자" onChange={(e) => setNewPassword(e.target.value)} />

        <label className="login-label" htmlFor="mypage-new2">새 비밀번호 확인</label>
        <input id="mypage-new2" type="password" className="login-input" value={newPasswordConfirm}
          autoComplete="new-password" onChange={(e) => setNewPasswordConfirm(e.target.value)} />

        {message(passwordMsg)}
        <button type="submit" className="login-button" disabled={savingPassword}>
          {savingPassword ? '변경 중…' : '비밀번호 변경'}
        </button>
      </form>

      <form className="mypage-section" onSubmit={saveKey} noValidate>
        <h2>OpenAI API Key</h2>
        <p className="mypage-key-status">
          {me.HAS_API_KEY
            ? <>등록됨 <strong>{me.API_KEY_MASKED}</strong>
                {me.API_KEY_UPDATED_AT && <span className="mypage-readonly"> · {new Date(me.API_KEY_UPDATED_AT).toLocaleString('ko-KR')}</span>}</>
            : <span className="mypage-readonly">등록된 키가 없어요. 표지를 만들 때마다 직접 입력해야 해요.</span>}
        </p>

        <label className="login-label" htmlFor="mypage-apikey">{me.HAS_API_KEY ? '새 키로 바꾸기' : '키 등록'}</label>
        <input id="mypage-apikey" type="password" className="login-input" value={apiKeyInput} autoComplete="off"
          maxLength={300} placeholder="sk-..." onChange={(e) => setApiKeyInput(e.target.value)} />
        <p className="account-hint">서버에 암호화해서 저장해요. 화면에는 앞·뒤 몇 글자만 보여요.</p>

        {message(keyMsg)}
        <div className="mypage-key-actions">
          {me.HAS_API_KEY && (
            <button type="button" className="account-secondary-button mypage-danger" disabled={savingKey}
              onClick={() => setConfirmDelete(true)}>
              키 삭제
            </button>
          )}
          <button type="submit" className="login-button" disabled={savingKey}>
            {savingKey ? '저장 중…' : (me.HAS_API_KEY ? '키 변경' : '키 등록')}
          </button>
        </div>
      </form>

      {confirmDelete && (
        <MessageDialog
          message="API Key를 삭제할까요?"
          description="삭제하면 표지를 만들 때 키를 직접 입력해야 해요."
          confirmText="삭제"
          onClose={() => setConfirmDelete(false)}
          onConfirm={deleteKey}
        />
      )}
    </div>
  );
}
