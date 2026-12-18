// 위치: src/pages/ForgotPasswordPage.jsx
// 역할: 비밀번호 찾기 2단계
//   1단계 POST /password-reset/request {ID, EMAIL} → 메일로 6자리 코드 (계정이 없어도 같은 안내)
//   2단계 POST /password-reset/confirm {ID, CODE, NEW_PASSWORD}
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useFetch } from '../api/useFetch';
import '../styles/LoginPage.css';
import '../styles/Account.css';

// 서버 응답 코드별 안내 문구
function requestErrorMessage(err) {
  if (err.status === 429) return err.message;   // 60초에 한 번
  if (err.status === 502) return '메일을 보내지 못했어요. 잠시 후 다시 시도하거나 관리자에게 문의하세요.';
  if (err.code === 'VALIDATION_ERROR') return Object.values(err.details ?? {})[0] ?? err.message;
  return err.message || '요청을 처리하지 못했어요.';
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { request, loading } = useFetch();

  const [step, setStep] = useState(1);
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const sendCode = async () => {
    setError('');
    setNotice('');
    if (!userId.trim() || !email.trim()) {
      setError('아이디와 이메일을 입력하세요.');
      return;
    }
    try {
      const data = await request('/password-reset/request', {
        method: 'POST',
        body: { ID: userId.trim(), EMAIL: email.trim() },
      });
      setNotice(`${data.MESSAGE} 메일이 오지 않으면 스팸함도 확인해 주세요. (코드는 10분 동안 유효)`);
      setStep(2);
    } catch (err) {
      setError(requestErrorMessage(err));
    }
  };

  const confirm = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code)) {
      setError('인증코드는 숫자 6자리예요.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 64) {
      setError('새 비밀번호는 8~64자입니다.');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setError('새 비밀번호가 서로 달라요.');
      return;
    }
    try {
      await request('/password-reset/confirm', {
        method: 'POST',
        body: { ID: userId.trim(), CODE: code, NEW_PASSWORD: newPassword },
      });
      navigate('/login', { replace: true, state: { resetDone: true, signupId: userId.trim() } });
    } catch (err) {
      if (err.code === 'INVALID_RESET_CODE') {
        setError('인증코드가 맞지 않거나 만료됐어요. 5번 틀리면 코드가 폐기되니 새 코드를 받아 주세요.');
      } else if (err.code === 'VALIDATION_ERROR') {
        setError(Object.values(err.details ?? {})[0] ?? err.message);
      } else {
        setError(err.message || '비밀번호를 바꾸지 못했어요.');
      }
    }
  };

  return (
    <div className="login-page">
      <div className="login-card account-card">
        {step === 1 ? (
          <form className="login-form" onSubmit={(e) => { e.preventDefault(); sendCode(); }} noValidate>
            <h1 className="login-title">비밀번호 찾기</h1>
            <p className="login-desc">가입할 때 쓴 아이디와 이메일을 입력하면 인증코드를 보내 드려요.</p>

            <label className="login-label" htmlFor="reset-id">아이디</label>
            <input id="reset-id" className="login-input" value={userId} autoComplete="username"
              onChange={(e) => setUserId(e.target.value)} />

            <label className="login-label" htmlFor="reset-email">이메일</label>
            <input id="reset-email" type="email" className="login-input" value={email} autoComplete="email"
              onChange={(e) => setEmail(e.target.value)} />

            {error && <p className="login-error" role="alert">{error}</p>}

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? '보내는 중…' : '인증코드 받기'}
            </button>
            <div className="login-links">
              <button type="button" onClick={() => navigate('/login')}>로그인으로 돌아가기</button>
            </div>
          </form>
        ) : (
          <form className="login-form" onSubmit={confirm} noValidate>
            <h1 className="login-title">새 비밀번호 설정</h1>
            {notice && <p className="login-notice" aria-live="polite">{notice}</p>}

            <label className="login-label" htmlFor="reset-code">인증코드 (6자리)</label>
            <input id="reset-code" className="login-input" value={code} inputMode="numeric" maxLength={6}
              autoComplete="one-time-code"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />

            <label className="login-label" htmlFor="reset-new">새 비밀번호</label>
            <input id="reset-new" type="password" className="login-input" value={newPassword}
              autoComplete="new-password" placeholder="8~64자"
              onChange={(e) => setNewPassword(e.target.value)} />

            <label className="login-label" htmlFor="reset-new2">새 비밀번호 확인</label>
            <input id="reset-new2" type="password" className="login-input" value={newPasswordConfirm}
              autoComplete="new-password"
              onChange={(e) => setNewPasswordConfirm(e.target.value)} />

            {error && <p className="login-error" role="alert">{error}</p>}

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? '변경 중…' : '비밀번호 변경'}
            </button>
            <button type="button" className="account-secondary-button" disabled={loading} onClick={sendCode}>
              인증코드 다시 받기
            </button>
            <div className="login-links">
              <button type="button" onClick={() => { setStep(1); setError(''); setNotice(''); }}>
                아이디·이메일 다시 입력
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
