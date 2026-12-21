import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import BookForm from '../components/BookForm';
import ImgGeneratorTab from '../components/ImgGeneratorTab';
import "../styles/ImgGenerator.css";
import { useFetch } from '../api/useFetch';
import MessageDialog from '../components/MessageDialog';
import { BOOK_STATUS } from '../constants/bookStatus';
import { uploadCoverIfNeeded } from '../api/coverUpload';

// 로그인할 때 LoginPage가 저장한 사용자 정보 { id, userNm }
function getLoginUser() {
  try {
    return JSON.parse(localStorage.getItem('loginUser')) ?? {};
  } catch {
    return {};
  }
}

// 도서 등록 페이지 (/books/new)
export default function BookNewPage() {
  const navigate = useNavigate();
  const draft = useLocation().state?.coverDraft;
  const loginUser = getLoginUser();
  const [genres, setGenres] = useState([]);
  const { request: fetchGenres, error: genreError } = useFetch();
  const { request: saveBook, loading: saving, error: saveError } = useFetch();
  const [coverUrl, setCoverUrl] = useState(draft?.image ?? '');
  const [notice, setNotice] = useState(null); // 알림창: { message, after(닫은 뒤 할 일) }

  // 장르 목록: GET /genre
  useEffect(() => {
    fetchGenres('/genre')
      .then(setGenres)
      .catch(() => {});
  }, [fetchGenres]);

  // 로그인 안 했으면 팝업 → 로그인 화면으로 (책이 작성자 없이 저장되는 걸 막음)
  const alerted = useRef(false); // 개발 모드에서 팝업이 두 번 뜨는 걸 막음
  useEffect(() => {
    if (loginUser.id || alerted.current) return;
    alerted.current = true;
    // 로그인 필요 알림 → [확인] 누르면 로그인 화면으로
    setNotice({ message: '로그인 후 도서를 등록할 수 있어요.', after: () => navigate('/login', { replace: true }) });
  }, [loginUser.id, navigate]);

  // 도서 등록: POST /books → 성공하면 새 도서 상세 화면으로 이동
  // [임시저장] status가 DRAFT면 작성중으로 저장 → 수정 화면으로 이동해 이어서 작성
  //           status가 PUBLISHED면 완료로 저장 → 상세 화면으로 이동 (기존과 같음)
  const saveNewBook = async (values, status) => {
    const now = new Date().toISOString();
    try {
      // 표지가 base64면 S3에 올리고 주소로 바꿈 (실패하면 base64 그대로)
      const finalCoverUrl = await uploadCoverIfNeeded(coverUrl);
      if (finalCoverUrl !== coverUrl) setCoverUrl(finalCoverUrl); // 저장이 실패해도 다시 올리지 않게
      const saved = await saveBook('/books', {
        method: 'POST',
        body: {
          ...values,
          AUTHOR_NM: values.AUTHOR_NM || loginUser.userNm || '',
          AUTHOR_ID: loginUser.id,
          COVER_IMAGE_URL: finalCoverUrl,
          CREATED_AT: now,
          UPDATED_AT: now,
          STATUS: status,
        },
      });
      if (status === BOOK_STATUS.DRAFT) {
        // [임시저장] 임시저장 알림 → [확인] 누르면 수정 화면으로 이동해 이어서 작성
        setNotice({ message: '임시저장했어요.', description: '이어서 작성할 수 있어요.', after: () => navigate(`/books/${saved.ID}/edit`) });
        return;
      }
      // 등록 완료 알림 → [확인] 누르면 새 도서 상세 화면으로
      setNotice({ message: '도서를 등록했어요.', after: () => navigate(`/books/${saved.ID}`) });
    } catch {
      // 오류 문구는 saveError로 아래에 표시됨
    }
  };

  // 알림창: 일찍 return하는 화면에서도 보이도록 변수로 만들어 둠
  const dialog = notice && (
    <MessageDialog
      message={notice.message}
      description={notice.description}
      onClose={() => { const after = notice.after; setNotice(null); after?.(); }}
    />
  );

  // 로그인 화면으로 넘어가기 전, 알림창만 보여 줌
  if (!loginUser.id) return dialog;

  const renderCover = (values) => (
    <div className="book-cover-panel">
        {coverUrl ? (
          <img className="book-cover-image" src={coverUrl} alt={`새 표지`} />
        ) : (
          <div className="book-form-cover-box book-form-cover-empty">
            <strong>등록된 표지가 없어요</strong>
            <span>아래 버튼으로 AI 표지를 만들 수 있어요.</span>
          </div>
        )}    <ImgGeneratorTab
        book={{ ...values, COVER_IMAGE_URL: coverUrl }}
        label={coverUrl ? 'AI 표지 수정' : 'AI 표지 생성'}
        initialKeywords={draft?.keywords}
        initialRequest={draft?.prompt}
        onApply={setCoverUrl}
      />
    </div>
  );

  // bookForm 포함 에러면 옆에 표시, id 에러면 일반 에러로 표시하기 위한 필터
  const bookFormFields = new Set(['title', 'content', 'genre']);
  const formServerErrors =
    saveError?.code === 'VALIDATION_ERROR'
      ? Object.fromEntries(
          Object.entries(saveError.details ?? {}).filter(([field]) =>
            bookFormFields.has(field.toLowerCase())
          )
        )
      : {};
  const hasFormServerErrors = Object.keys(formServerErrors).length > 0;
  const idError = Object.entries(saveError?.details ?? {})
    .find(([field]) => field.toLowerCase() === 'id')?.[1];

  return (
    <main className="book-form-page">
      <h1 className="book-form-title">도서 등록</h1>
      {genreError && <p className="book-form-error" role="alert">장르 목록을 불러오지 못했어요.</p>}
      {saveError && !hasFormServerErrors && (
        <p className="book-form-error" role="alert">
          {idError
            ? `도서 번호 형식이 올바르지 않습니다. ${idError}`
            : saveError.code === 'VALIDATION_ERROR'
              ? saveError.message
              : '도서를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.'}
        </p>
      )}
      <BookForm
        defaultValues={draft?.book}
        genres={genres}
        defaultAuthor={loginUser.userNm ?? ''}
        cover={renderCover}
        onCoverUpload={setCoverUrl}
        coverDirty={coverUrl !== ''}
        onSubmit={(values) => saveNewBook(values, BOOK_STATUS.PUBLISHED)}
        onDraft={(values) => saveNewBook(values, BOOK_STATUS.DRAFT)}
        onCancel={() => navigate('/books')}
        submitting={saving}
        serverErrors={formServerErrors}
      />
      {dialog}
    </main>
  );
}
