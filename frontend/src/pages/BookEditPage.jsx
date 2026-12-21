import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import BookForm from '../components/BookForm';
import ImgGeneratorTab from '../components/ImgGeneratorTab';
import "../styles/ImgGenerator.css";
import DeleteBookDialog from '../components/DeleteBookDialog';
import { getLoginUserId } from '../utils/bookPermissions';
import { useFetch } from '../api/useFetch';
import MessageDialog from '../components/MessageDialog';
import { BOOK_STATUS } from '../constants/bookStatus';
import { uploadCoverIfNeeded } from '../api/coverUpload';

// 도서 수정 페이지 (/books/:id/edit)
export default function BookEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [genres, setGenres] = useState([]);
  const [coverUrl, setCoverUrl] = useState(''); // 화면에 보이는 표지 (AI로 새로 만들면 여기만 바뀜)
  const [confirmingDelete, setConfirmingDelete] = useState(false); // 삭제 확인창 열림 여부
  const [notice, setNotice] = useState(null); // 알림창: { message, description, after(닫은 뒤 할 일) }

  const { request: fetchBook, loading: loadingBook, error: bookError } = useFetch();
  const { request: fetchGenres } = useFetch();
  const { request: saveBook, loading: saving, error: saveError } = useFetch();

  useEffect(() => {
    let ignore = false; // 개발 모드에서 두 번 실행될 때 팝업이 두 번 뜨는 걸 막음
    const loginId = getLoginUserId();
    // 로그인 안 했으면 책을 불러오기 전에 바로 알림 → 로그인 화면으로
    // (책을 먼저 불러오면, 없는 책일 때 '불러오지 못했어요'가 먼저 떠서 로그인 안내가 안 보임)
    if (!loginId) {
      setNotice({ message: '로그인 후 이용할 수 있어요.', after: () => navigate('/login', { replace: true }) });
      return;
    }
    fetchBook(`/books/${id}`)
      .then((data) => {
        if (ignore) return;
        // 내 책만 수정 가능: 남의 책이면 팝업 → 목록으로
        if (data.AUTHOR_ID !== loginId) {
          setNotice({ message: '본인이 등록한 도서만 수정할 수 있어요.', after: () => navigate('/books', { replace: true }) });
          return;
        }
        setBook(data);
        setCoverUrl(data.COVER_IMAGE_URL ?? '');
      })
      .catch(() => {});
    fetchGenres('/genre')
      .then(setGenres)
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [id, fetchBook, fetchGenres, navigate]);

  // 저장: PATCH /books/{ID} → 상세 화면으로 이동
  const handleSubmit = async (values) => {
    try {
      // 표지가 base64면 S3에 올리고 주소로 바꿈 (실패하면 base64 그대로)
      const finalCoverUrl = await uploadCoverIfNeeded(coverUrl);
      if (finalCoverUrl !== coverUrl) setCoverUrl(finalCoverUrl); // 저장이 실패해도 다시 올리지 않게
      await saveBook(`/books/${id}`, {
        method: 'PATCH',
        body: {
          ...values,
          COVER_IMAGE_URL: finalCoverUrl,
          UPDATED_AT: new Date().toISOString(),
          STATUS: BOOK_STATUS.PUBLISHED, // [임시저장] 저장 버튼은 항상 '완료' (작성중인 책이면 이때 완료로 바뀜)
        },
      });
      // 저장 완료 알림 → [확인] 누르면 상세 화면으로 ([임시저장] 작성중이던 책이면 '완료' 문구)
      setNotice({
        message: book?.STATUS === BOOK_STATUS.DRAFT ? '작성을 완료했어요.' : '수정 내용을 저장했어요.',
        after: () => navigate(`/books/${id}`),
      });
    } catch {
      // 오류 문구는 saveError로 아래에 표시됨
    }
  };

  // [임시저장] 작성중인 책만: 작성중 상태 그대로 저장하고 수정 화면에 머무름
  const handleDraft = async (values) => {
    try {
      // 표지가 base64면 S3에 올리고 주소로 바꿈 (실패하면 base64 그대로)
      const finalCoverUrl = await uploadCoverIfNeeded(coverUrl);
      if (finalCoverUrl !== coverUrl) setCoverUrl(finalCoverUrl); // 저장이 실패해도 다시 올리지 않게
      const saved = await saveBook(`/books/${id}`, {
        method: 'PATCH',
        body: {
          ...values,
          COVER_IMAGE_URL: finalCoverUrl,
          UPDATED_AT: new Date().toISOString(),
          STATUS: BOOK_STATUS.DRAFT,
        },
      });
      setBook(saved);                              // 저장된 내용을 "처음 값"으로 (바뀐 게 없음 상태)
      setCoverUrl(saved.COVER_IMAGE_URL ?? '');
      setNotice({ message: '임시저장했어요.' });
    } catch {
      // 오류 문구는 saveError로 아래에 표시됨
    }
  };

  // 삭제: DELETE /books/{ID} → 목록으로 이동
  const handleDelete = async () => {
    setConfirmingDelete(false);
    try {
      await saveBook(`/books/${id}`, { method: 'DELETE' });
      // 삭제 완료 알림 → [확인] 누르면 목록으로
      setNotice({ message: '도서를 삭제했어요.', after: () => navigate('/books', { replace: true }) });
    } catch {
      // 오류 문구는 saveError로 아래에 표시됨
    }
  };

  // 알림창: 일찍 return하는 화면(불러오는 중·오류)에서도 보이도록 변수로 만들어 둠
  // (로그인 안 함·남의 책이면 book이 비어 있어서 '불러오는 중' 화면 위에 알림이 뜸)
  const dialog = notice && (
    <MessageDialog
      message={notice.message}
      description={notice.description}
      onClose={() => { const after = notice.after; setNotice(null); after?.(); }}
    />
  );

  if (loadingBook || (!book && !bookError)) {
    return <main className="book-form-page"><p>도서 정보를 불러오는 중이에요…</p>{dialog}</main>;
  }
  if (bookError) {
    return (
      <main className="book-form-page">
        <p className="book-form-error" role="alert">도서 정보를 불러오지 못했어요.</p>
        <button type="button" className="book-form-button" onClick={() => navigate('/books')}>
          목록으로
        </button>
        {dialog}
      </main>
    );
  }

  const coverChanged = coverUrl !== (book.COVER_IMAGE_URL ?? '');
  const isDraft = book.STATUS === BOOK_STATUS.DRAFT; // [임시저장] 작성중인 책인지

  // 표지 칸: 현재 표지(없으면 안내) + AI 표지 생성/수정 버튼
  const cover = (
    <div className="book-cover-panel">
      {coverUrl ? (
        <img className="book-cover-image" src={coverUrl} alt={`${book.TITLE} 표지`} />
      ) : (
        <div className="book-form-cover-box book-form-cover-empty">
          <strong>등록된 표지가 없어요</strong>
          <span>아래 버튼으로 AI 표지를 만들 수 있어요.</span>
        </div>
      )}
      {coverChanged && <p className="book-cover-note">새 표지가 적용됐어요. 저장을 눌러야 반영돼요.</p>}
      {/* AI 표지 담당: book으로 프롬프트를 만들고, 새 표지를 고르면 onApply(Data URL)를 호출 */}
      <ImgGeneratorTab
        book={{ ...book, COVER_IMAGE_URL: coverUrl }}
        label={coverUrl ? 'AI 표지 수정' : 'AI 표지 생성'}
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
      <h1 className="book-form-title">{isDraft ? '도서 이어서 작성' : '도서 수정'}</h1>
      {saveError && !hasFormServerErrors && (
        <p className="book-form-error" role="alert">
          {saveError.code === 'ACCESS_DENIED'
            ? '이 도서를 수정할 권한이 없습니다.'
            : saveError.code === 'BOOK_NOT_FOUND'
              ? '해당 도서는 이미 삭제되어 작업할 수 없습니다. 도서 목록을 새로 확인해 주세요.'
              : idError
                ? `도서 번호 형식이 올바르지 않습니다. ${idError}`
                : saveError.code === 'VALIDATION_ERROR'
                  ? saveError.message
                  : '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'}
        </p>
      )}
      {confirmingDelete && (
        <DeleteBookDialog
          title={book.TITLE}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={handleDelete}
        />
      )}
      <BookForm
        genres={genres}
        initialBook={book}
        cover={cover}
        onCoverUpload={setCoverUrl}
        coverDirty={coverChanged}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/books/${id}`)}
        onDelete={() => setConfirmingDelete(true)}
        onDraft={isDraft ? handleDraft : null}
        allowCleanSubmit={isDraft}
        submitting={saving}
        serverErrors={formServerErrors}
      />
      {dialog}
    </main>
  );
}
