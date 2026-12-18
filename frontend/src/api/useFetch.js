import { useCallback, useState } from 'react';
import { cacheBooks, readCache } from './offlineCache';

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

// 화면 위쪽 안내 띠(OfflineBanner)에 지금 상태를 알리는 신호
const notify = (name) => window.dispatchEvent(new Event(name));

export function useFetch() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const request = useCallback(async (path, { method = 'GET', body } = {}) => {
        setLoading(true);
        setError(null);

        try {
            if (!API_URL) {
                throw new Error('.env에 VITE_API_URL을 설정하세요.');
            }

            const options = { method, headers: {} };

            // 로그인 토큰(JWT)이 있으면 모든 요청에 실어 보낸다 (등록·수정·삭제 권한 확인용)
            const token = localStorage.getItem('token');
            if (token) {
                options.headers['Authorization'] = `Bearer ${token}`;
            }

            if (body !== undefined) {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(body);
            }

            let res;
            try {
                res = await fetch(`${API_URL}${path}`, options);
            } catch (networkErr) {
                // 서버에 아예 닿지 않는 경우(인터넷 끊김, 서버 꺼짐)
                if (method === 'GET' && path.startsWith('/books')) {
                    const cached = await readCache(path);
                    if (cached) {
                        notify('offline-cache-used'); // "저장된 데이터를 보여주는 중" 안내 띠 표시
                        return cached.data;
                    }
                }
                if (method !== 'GET') {
                    throw new Error('오프라인 상태에서는 등록·수정·삭제할 수 없어요.');
                }
                throw networkErr;
            }

            // 등록·수정·삭제 중 토큰이 없거나 만료(401)되면 다시 로그인하게 한다 (조회는 로그인 없이도 가능)
            if (res.status === 401 && method !== 'GET') {
                localStorage.removeItem('token');
                localStorage.removeItem('loginUser');
                window.location.href = '/login';
                throw new Error('로그인이 만료됐어요. 다시 로그인해주세요.');
            }

            if (!res.ok) {
                const payload = await res.json().catch(() => null);

                const error = new Error(
                    payload?.message || `요청 실패 (${res.status})`
                );

                error.status = payload?.status ?? res.status;
                error.code = payload?.code;
                error.details = payload?.details ?? {};

                throw error;
            }

            notify('api-online');
            if (res.status === 204) return undefined;

            const data = await res.json();
            if (method === 'GET' && path.startsWith('/books')) {
                cacheBooks(path, data); // 성공한 조회는 오프라인용으로 저장(기다리지 않음)
            }
            return data;
        } catch (err) {
            setError(err);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    return { request, loading, error };
}
