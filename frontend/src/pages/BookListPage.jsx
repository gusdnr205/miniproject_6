// 내 도서 목록 화면 (담당: 최연진)
// 맡은 기능: 도서 목록 조회 / 빈 목록 / 조건 조회(검색·장르) / 상세 페이지 이동
//
// 주소: /books  (App.jsx 라우터에 연결)
// - 관리자는 전체 도서, 일반 사용자는 로그인 ID로 "내 책"을 불러옴
// - 카드 클릭 → /books/{책ID} (상세),  [새 도서 등록] → /books/new
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useFetch } from '../api/useFetch';
import DeleteBookDialog from '../components/DeleteBookDialog';
import MessageDialog from '../components/MessageDialog';
import { canDeleteBook, getLoginUserId, isAdmin } from '../utils/bookPermissions';
import { BOOK_STATUS, BOOK_STATUS_LABEL, STATUS_OPTIONS } from '../constants/bookStatus';
import './BookListPage.css';

// 서버 주소는 각 파일에 적지 않고 .env의 VITE_API_URL 한 곳에서 관리 (useFetch가 붙여줌)

// "2026-11-20T00:00:00.000Z" → "2026.11.20"
function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}.${mm}.${dd}`;
}

// 등록일 선택칸 목록 (days: 오늘부터 며칠 전까지 볼지, ''면 전체)
const DATE_OPTIONS = [
  { value: '', label: '등록일: 전체 기간' },
  { value: '0', label: '오늘' },
  { value: '7', label: '최근 7일' },
  { value: '30', label: '최근 30일' },
  { value: '90', label: '최근 3개월' },
];

// "최근 7일" → 7일 전 0시 0분을 "2026-11-16T..." 형태로 바꿈
function getStartDate(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0); // 그날 0시부터
  d.setDate(d.getDate() - Number(days));
  return d.toISOString();
}

// 한 페이지에 보여 줄 권수: 한 줄 4권 × 2줄 (서버 기본값도 8권)
const PAGE_SIZE = 8;

// API 명세서 기준 경로 (서버 주소 뒤에 붙는 부분)
//   내 도서 목록 : /books?AUTHOR_ID={로그인ID}&_sort=CREATED_AT&_order=desc&_draftFirst=true (작성중 먼저, 최신 등록순)
//   검색        : ...&keyword={검색어}  (서버가 제목·저자에서 찾음, 비어 있으면 생략)
//   장르 필터    : ...&GENRE={장르ID}  ("장르 전체"면 생략)
//   등록일  : ...&CREATED_AT_gte={시작 날짜}  (그 날짜 이후에 만든 책만, "전체"면 생략)
//   상태    : ...&STATUS=DRAFT 또는 PUBLISHED  ("상태: 전체"면 생략) [임시저장]
//   페이지  : ...&page={0부터}&size=8  → 응답 { items, page, size, totalElements, totalPages }
// 예전에는 전체를 받아 화면에서 검색·정렬했지만, 도서가 많으면 응답이 커져서(8,000건 5.7MB)
// 검색·작성중 먼저 정렬·페이지 나누기를 모두 서버에서 한다.
function buildBooksUrl(authorId, keyword, genre, days, status, page) {
  const params = new URLSearchParams({ _sort: 'CREATED_AT', _order: 'desc', _draftFirst: 'true' });
  // 관리자만 작성자 필터를 생략해 다른 사용자의 도서도 관리할 수 있다.
  if (!isAdmin(authorId)) params.append('AUTHOR_ID', authorId);
  if (keyword) params.append('keyword', keyword);
  if (genre) params.append('GENRE', genre);
  if (days !== '') params.append('CREATED_AT_gte', getStartDate(days));
  if (status) params.append('STATUS', status);
  params.append('page', String(page));
  params.append('size', String(PAGE_SIZE));
  return `/books?${params.toString()}`;
}

// 페이지 번호 버튼 목록: 현재 페이지 앞뒤로 최대 5개 (0부터 시작하는 번호)
function pageNumbers(current, totalPages) {
  const count = Math.min(5, totalPages);
  const start = Math.min(Math.max(0, current - 2), totalPages - count);
  return Array.from({ length: count }, (_, i) => start + i);
}

export default function BookListPage() {
  const navigate = useNavigate();
  // Header의 로고·'도서 목록' 버튼이 보낸 리셋 신호 (누를 때마다 값이 바뀜, 주소로 직접 들어오면 undefined)
  const resetToken = useLocation().state?.resetFilter;
  const { request } = useFetch(); // 팀 공용 요청 도구
  const authorId = getLoginUserId();
  const openDetail = (id) => navigate(`/books/${id}`);
  const goCreate = () => navigate('/books/new');

  const [books, setBooks] = useState([]);
  const [page, setPage] = useState(0); // 지금 보는 페이지 (0부터)
  const [pageInfo, setPageInfo] = useState({ totalElements: 0, totalPages: 0 });
  const [genres, setGenres] = useState([]);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [notice, setNotice] = useState(null); // 알림창: { message } (목록에 그대로 머무르므로 after 없음)
  const [deleteError, setDeleteError] = useState('');

  // 입력 중인 값 (검색 버튼을 누르기 전)
  const [keywordInput, setKeywordInput] = useState('');
  const [genreInput, setGenreInput] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [statusInput, setStatusInput] = useState(''); // [임시저장] 상태 선택칸
  // 실제로 검색에 쓰는 값 (검색 버튼을 누르면 바뀜)
  const [filter, setFilter] = useState({ keyword: '', genre: '', days: '', status: '' });

  // status: 'loading' | 'done' | 'error'
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);

  // 장르 목록: 처음 한 번만
  useEffect(() => {
    request('/genre')
      .then(setGenres)
      .catch(() => setGenres([]));
  }, [request]);

  // 책 목록: 처음 + 검색할 때마다 + 페이지를 옮길 때마다
  // 검색어·작성중 먼저 정렬은 서버가 처리하므로 받은 페이지를 그대로 보여 준다
  useEffect(() => {
    if (!authorId) return; // 로그인 안 했으면 불러오지 않음
    let ignore = false;
    async function load() {
      setStatus('loading');
      try {
        const data = await request(buildBooksUrl(authorId, filter.keyword, filter.genre, filter.days, filter.status, page));
        if (ignore) return;
        // 삭제 등으로 지금 페이지가 비었으면 마지막 페이지로 이동 (그 페이지를 다시 불러옴)
        if (data.items.length === 0 && page > 0 && data.totalPages > 0) {
          setPage(data.totalPages - 1);
          return;
        }
        setBooks(data.items);
        setPageInfo({ totalElements: data.totalElements, totalPages: data.totalPages });
        setStatus('done');
      } catch (err) {
        if (ignore) return;
        console.error(err);
        setStatus('error');
      }
    }
    load();
    return () => { ignore = true; };
  }, [authorId, filter, page, retry, request]);

  // 페이지 이동: 선택은 페이지마다 따로라 비우고, 맨 위로 올린다
  const goPage = (next) => {
    if (next < 0 || next >= pageInfo.totalPages || next === page) return;
    setSelectedIds(new Set());
    setDeleteError('');
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 검색 (버튼 또는 Enter)
  const handleSearch = (e) => {
    e.preventDefault();
    // 화면에 보이지 않는 도서가 선택 삭제에 남지 않도록 검색할 때 선택을 초기화한다.
    setSelectedIds(new Set());
    setDeleteError('');
    setPage(0); // 조건이 바뀌면 첫 페이지부터
    setFilter({ keyword: keywordInput.trim(), genre: genreInput, days: dateInput, status: statusInput });
  };

  // 검색 조건 지우고 전체 목록으로
  const resetSearch = () => {
    setKeywordInput('');
    setGenreInput('');
    setDateInput('');
    setStatusInput('');
    setSelectedIds(new Set());
    setDeleteError('');
    setPage(0);
    setFilter({ keyword: '', genre: '', days: '', status: '' });
  };

  // 리셋 신호가 오면 검색 조건을 지우고 전체 목록으로 (신호가 바뀔 때만 실행)
  useEffect(() => {
    if (resetToken) resetSearch();
  }, [resetToken]);

  const genreNameOf = (code) => genres.find((g) => g.ID === Number(code))?.GENRE_NM ?? '';
  const isFiltering = Boolean(filter.keyword || filter.genre || filter.days || filter.status);
  const deletableBooks = books.filter((book) => canDeleteBook(authorId, book));
  const selectedBooks = deletableBooks.filter((book) => selectedIds.has(book.ID));
  const allSelected = deletableBooks.length > 0 && selectedBooks.length === deletableBooks.length;

  function toggleSelection(id, checked) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleDeleteSelected() {
    setConfirmingDelete(false);
    const currentUserId = getLoginUserId();
    const targets = selectedBooks.filter((book) => canDeleteBook(currentUserId, book));
    if (deleting || targets.length === 0) return;

    setDeleting(true);
    setDeleteError('');
    try {
      // JSON Server에는 일괄 삭제 API가 없으므로 도서별로 요청한다.
      // 일부만 실패하면 성공한 항목만 제거하고 실패한 항목은 선택 상태로 남긴다.
      const results = await Promise.allSettled(targets.map((book) => (
        request(`/books/${encodeURIComponent(book.ID)}`, { method: 'DELETE' })
      )));
      const removedIds = new Set(targets.filter((_, index) => results[index].status === 'fulfilled').map((book) => book.ID));
      const failedCount = targets.length - removedIds.size;
      const deniedCount = results.filter((result) => result.status === 'rejected' && result.reason?.code === 'ACCESS_DENIED').length;
      const otherFailedCount = failedCount - deniedCount;
      setBooks((current) => current.filter((book) => !removedIds.has(book.ID)));
      setSelectedIds((current) => new Set([...current].filter((id) => !removedIds.has(id))));
      // 지운 만큼 뒤 페이지의 책이 앞으로 당겨지고 전체 권수도 바뀌므로 지금 페이지를 다시 불러온다
      if (removedIds.size > 0) setRetry((n) => n + 1);
      if (failedCount) {
        const messages = [];
        if (deniedCount > 0) { messages.push(`${deniedCount}권은 삭제 권한이 없어 삭제하지 못했어요.`); }
        if (otherFailedCount > 0) { messages.push(`${otherFailedCount}권을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.`); }
        setDeleteError(messages.join('\n'));
      }
        // setDeleteError(`${failedCount}권을 삭제하지 못했어요. 선택된 도서를 다시 시도해 주세요.`);
      // 1권 이상 지웠으면 삭제 완료 알림 (실패한 권수는 위 빨간 문구로 따로 보여 줌)
      if (removedIds.size > 0) setNotice({ message: `도서 ${removedIds.size}권을 삭제했어요.` });
    } finally {
      setDeleting(false);
    }
  }

  // 목록 영역: 상황에 따라 다른 내용
  let content;
  if (!authorId) {
    content = (
      <div className="list-state">
        <strong>로그인이 필요해요</strong>
        <p>로그인하면 내가 등록한 도서를 볼 수 있어요.</p>
        <button type="button" className="list-btn list-btn-primary" onClick={() => navigate('/login')}>로그인하러 가기</button>
      </div>
    );
  } else if (status === 'loading') {
    content = <div className="list-state">도서 목록을 불러오는 중이에요…</div>;
  } else if (status === 'error') {
    content = (
      <div className="list-state">
        <strong>도서 목록을 불러오지 못했어요</strong>
        <p>서버 연결과 요청 내용을 확인하고 다시 시도해주세요.</p>
        <button type="button" className="list-btn" onClick={() => setRetry((n) => n + 1)}>다시 시도</button>
      </div>
    );
  } else if (books.length === 0) {
    // 검색 중이면 "검색 결과 없음", 아니면 "빈 목록"
    content = (
      <div className="list-empty">
        <div className="list-empty-icon" aria-hidden="true">📖</div>
        <strong>{isFiltering ? '검색 결과가 없어요' : '첫 번째 도서를 등록해보세요'}</strong>
        <p>{isFiltering ? '다른 검색어나 장르, 날짜로 다시 찾아보세요.' : '등록한 도서는 여기에 카드로 모여요.'}</p>
        {isFiltering ? (
          <button type="button" className="list-btn list-btn-primary" onClick={resetSearch}>전체 목록 보기</button>
        ) : (
          <button type="button" className="list-btn list-btn-primary" onClick={goCreate}>+ 새 도서 등록</button>
        )}
      </div>
    );
  } else {
    content = (
      <>
        <p className="list-count">{isFiltering ? '검색 결과' : '전체'} {pageInfo.totalElements}권 · 작성중 먼저, 최신 등록순</p>
        {deletableBooks.length > 0 && (
          <div className="list-selection">
            <label>
              <input
                type="checkbox"
                checked={allSelected}
                disabled={deleting}
                onChange={(event) => setSelectedIds(new Set(event.target.checked ? deletableBooks.map((book) => book.ID) : []))}
              />
              전체 선택
            </label>
            <button
              type="button"
              className="list-btn list-btn-danger"
              disabled={deleting || selectedBooks.length === 0}
              onClick={() => setConfirmingDelete(true)}
            >
              {deleting ? '삭제 중…' : `선택 삭제 (${selectedBooks.length})`}
            </button>
          </div>
        )}
        <div className="list-grid">
          {books.map((book) => (
            <article key={book.ID} className="list-card" onClick={() => openDetail(book.ID)}>
              {canDeleteBook(authorId, book) && (
                <label className="list-card-select" onClick={(event) => event.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`${book.TITLE} 선택`}
                    checked={selectedIds.has(book.ID)}
                    disabled={deleting}
                    onChange={(event) => toggleSelection(book.ID, event.target.checked)}
                  />
                </label>
              )}
              <div className="list-card-cover-area">
                {book.COVER_IMAGE_URL ? (
                  <img className="list-card-cover" src={book.COVER_IMAGE_URL} alt={`${book.TITLE} 표지`} />
                ) : (
                  <div className="list-card-cover list-card-cover-empty">표지 없음</div>
                )}
                {/* [임시저장] 작성중인 책은 표지 오른쪽 위에 뱃지 */}
                {book.STATUS === BOOK_STATUS.DRAFT && (
                  <span className="list-card-badge">{BOOK_STATUS_LABEL.DRAFT}</span>
                )}
              </div>
              <div className="list-card-body">
                <h3 className="list-card-title">{book.TITLE}</h3>
                <p className="list-card-meta">
                  {book.AUTHOR_NM}
                  {genreNameOf(book.GENRE) && <> · {genreNameOf(book.GENRE)}</>}
                </p>
                <div className="list-card-footer">
                  <span>등록일 {formatDate(book.CREATED_AT)}</span>
                  <span className="list-card-arrow" aria-hidden="true">↗</span>
                </div>
              </div>
            </article>
          ))}
        </div>
        {pageInfo.totalPages > 1 && (
          <nav className="list-pagination" aria-label="페이지 이동">
            <button type="button" className="list-btn" disabled={deleting || page === 0} onClick={() => goPage(page - 1)}>
              ‹ 이전
            </button>
            {pageNumbers(page, pageInfo.totalPages).map((n) => (
              <button
                key={n}
                type="button"
                className={n === page ? 'list-btn list-btn-primary' : 'list-btn'}
                aria-current={n === page ? 'page' : undefined}
                disabled={deleting}
                onClick={() => goPage(n)}
              >
                {n + 1}
              </button>
            ))}
            <button
              type="button"
              className="list-btn"
              disabled={deleting || page >= pageInfo.totalPages - 1}
              onClick={() => goPage(page + 1)}
            >
              다음 ›
            </button>
          </nav>
        )}
      </>
    );
  }

  return (
    <div className="list-page">
      <div className="list-heading">
        <div>
          <h1 className="list-title">{isAdmin(authorId) ? '전체 도서 목록' : '내 도서 목록'}</h1>
          <p className="list-subtitle">등록한 도서를 찾고 표지를 관리하세요.</p>
        </div>
        <button type="button" className="list-btn list-btn-primary" onClick={goCreate}>+ 새 도서 등록</button>
      </div>

      {/* 검색 줄: form으로 감싸서 Enter로도 검색 */}
      <form className="list-search" onSubmit={handleSearch}>
        <input
          className="list-input list-search-keyword"
          disabled={deleting}
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
          placeholder="제목 또는 저자 검색"
        />
        <select className="list-input list-search-genre" value={genreInput} disabled={deleting} onChange={(e) => setGenreInput(e.target.value)}>
          <option value="">장르 전체</option>
          {genres.map((g) => (
            <option key={g.ID} value={g.ID}>{g.GENRE_NM}</option>
          ))}
        </select>
        <select className="list-input list-search-date" value={dateInput} disabled={deleting} onChange={(e) => setDateInput(e.target.value)}>
          {DATE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select className="list-input list-search-status" value={statusInput} disabled={deleting} onChange={(e) => setStatusInput(e.target.value)}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <button type="submit" className="list-btn list-btn-primary" disabled={deleting}>검색</button>
      </form>

      {deleteError && <p className="list-delete-error" role="alert">{deleteError}</p>}
      {confirmingDelete && (
        <DeleteBookDialog count={selectedBooks.length} onCancel={() => setConfirmingDelete(false)} onConfirm={handleDeleteSelected} />
      )}
      {notice && <MessageDialog message={notice.message} onClose={() => setNotice(null)} />}
      {content}
    </div>
  );
}