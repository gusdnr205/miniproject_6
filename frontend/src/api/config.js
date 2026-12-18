// API 주소는 이 파일 한 곳에서 관리한다.
// 기본값은 상대 경로 /api: 개발에선 Vite 프록시, 배포에선 nginx가 /api를 떼고 Spring Boot(8080)로 넘긴다.
// 예) /api/books → http://localhost:8080/books, /api/api/insights/keywords → /api/insights/keywords
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
