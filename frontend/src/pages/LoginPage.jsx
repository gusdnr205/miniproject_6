import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import "../styles/LoginPage.css";
import "../styles/Account.css";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

// ★ 로그인 잠금 설정: 5번 틀리면 30초 잠금
const MAX_FAIL = 5;
const LOCK_MS = 30 * 1000;

// ★ 저장된 실패 횟수와 잠금 해제 시각 꺼내기 (새로고침해도 유지)
function getLock() {
  try {
    return JSON.parse(localStorage.getItem("loginLock")) ?? { fail: 0, until: 0 };
  } catch {
    return { fail: 0, until: 0 };
  }
}

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();
  // 회원가입·비밀번호 재설정 직후 이동해 왔으면 아이디를 미리 채우고 안내 문구 표시
  const signupId = location.state?.signupId;
  const notice = location.state?.resetDone
    ? "비밀번호를 바꿨어요. 새 비밀번호로 로그인하세요."
    : signupId ? "회원가입이 완료됐어요. 로그인해 주세요." : "";
  const [userId, setUserId] = useState(signupId ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!userId.trim() || !password.trim()) {
      setError("아이디와 비밀번호를 입력해주세요.");
      return;
    }

    // ★ 잠금 중이면 요청하지 않고 남은 시간 안내
    const lock = getLock();
    if (Date.now() < lock.until) {
      const sec = Math.ceil((lock.until - Date.now()) / 1000);
      setError(`로그인 시도가 너무 많아요. ${sec}초 후에 다시 시도해주세요.`);
      return;
    }

    setLoading(true);
    try {
      // JWT 로그인: POST /login 으로 아이디·비밀번호를 보내고, 성공하면 토큰을 받는다
      const res = await fetch(`${API_URL.replace(/\/+$/, "")}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ID: userId.trim(), PASSWORD: password }),
      });

      const errorData = !res.ok
        ? await res.json().catch(() => null)
        : null;

      // 401 = 아이디 또는 비밀번호가 틀림 (서버가 MEMBER_NOT_FOUND로 응답)
      if (res.status === 401 && errorData?.code === 'MEMBER_NOT_FOUND') {
        // ★ 실패 횟수 올리고, 5번째면 30초 잠금
        const fail = lock.fail + 1;
        const locked = fail >= MAX_FAIL;
        localStorage.setItem(
          "loginLock",
          JSON.stringify({ fail: locked ? 0 : fail, until: locked ? Date.now() + LOCK_MS : 0 })
        );
        setError(
          locked
            ? `${MAX_FAIL}번 틀려서 30초 동안 로그인할 수 없어요.`
            : `아이디 또는 비밀번호가 맞지 않아요. (${fail}/${MAX_FAIL})`
        );
        return;
      }
      if (!res.ok) throw new Error("로그인 요청을 처리하지 못했습니다.");
      const data = await res.json(); // { token, ID, USER_NM, role }
      if (!data.token) throw new Error('토큰이 없는 로그인 응답');

      // ★ 로그인 성공하면 실패 기록 초기화
      localStorage.removeItem("loginLock");

      // 비밀번호는 빼고 저장 + 이후 요청에 쓸 토큰도 저장
      const loginUser = { id: data.ID, userNm: data.USER_NM, role: data.role };
      localStorage.setItem("token", data.token);
      localStorage.setItem("loginUser", JSON.stringify(loginUser));
      onLogin(loginUser);
    } catch {
      setError("서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-visual">
          <div className="login-book">
            <span className="login-book-title">별빛 아래의 서점</span>
          </div>
          <p className="login-logo">북커버 AI</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <h1 className="login-title">로그인</h1>
          <p className="login-desc">로그인하고 내 도서 목록을 열어보세요.</p>

          <label className="login-label" htmlFor="userId">아이디</label>
          <input
            id="userId"
            className="login-input"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="아이디를 입력하세요"
            autoComplete="username"
          />

          <label className="login-label" htmlFor="password">비밀번호</label>
          <input
            id="password"
            type="password"
            className="login-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력하세요"
            autoComplete="current-password"
          />

          {notice && !error && <p className="login-notice" role="status">{notice}</p>}
          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "로그인 중…" : "로그인"}
          </button>
          <div className="login-links">
            <button type="button" onClick={() => navigate("/signup")}>회원가입</button>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={() => navigate("/forgot-password")}>비밀번호 찾기</button>
          </div>
        </form>
      </div>
    </div>
  );
}
