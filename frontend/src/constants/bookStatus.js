// 도서 상태 (백엔드 BookStatus enum과 같은 값)
// 상태가 작성중/완료 2개로 고정이라 장르처럼 서버에서 받아오지 않고 여기 한 곳에서만 관리
export const BOOK_STATUS = {
    DRAFT: 'DRAFT',         // 작성중 (임시저장)
    PUBLISHED: 'PUBLISHED', // 완료
};

// 화면에 보여줄 문구
export const BOOK_STATUS_LABEL = {
    DRAFT: '작성중',
    PUBLISHED: '완료',
};

// 목록 필터 선택칸 ('': 전체)
export const STATUS_OPTIONS = [
    { value: '', label: '상태: 전체' },
    { value: BOOK_STATUS.PUBLISHED, label: BOOK_STATUS_LABEL.PUBLISHED },
    { value: BOOK_STATUS.DRAFT, label: BOOK_STATUS_LABEL.DRAFT },
];