import { useEffect, useRef, useState } from 'react';
import MessageDialog from './MessageDialog';
import '../styles/BookForm.css';

const TITLE_MAX = 100; // 제목 최대 글자 수
const CONTENT_MAX = 1000; // 책 소개 최대 글자 수
const EMPTY_SERVER_ERRORS = {};

// 도서 등록·수정 공용 폼
// genres: 장르 목록 (GET /genre 결과)
// initialBook: 수정할 때 기존 도서 (등록이면 생략)
// defaultAuthor: 등록할 때 저자 칸 기본값 (예: 로그인한 사용자 이름)
// onSubmit: 저장 버튼 클릭 시 호출, { TITLE, AUTHOR_NM, GENRE, CONTENT }를 넘겨줌 (db.json 필드명 그대로)
// onCancel: 취소 버튼 클릭 시 호출
// submitting: 저장 중이면 true (버튼 비활성화)
// cover: 표지 칸에 보여줄 내용 (수정 화면에서 표지·AI 버튼을 넣을 때 사용, 없으면 안내 문구)
// onDelete: 넘기면 왼쪽 아래에 삭제 버튼이 생김 (수정 화면용)
// onDraft: 넘기면 "임시저장" 버튼이 생김. 제목만 검사하고 { TITLE, AUTHOR_NM, GENRE, CONTENT }를 넘겨줌 (최연진)
// allowCleanSubmit: true면 바뀐 내용이 없어도 저장 버튼을 누를 수 있음 (작성중인 책을 그대로 완료할 때)
function BookForm({
  genres = [],
  initialBook = null,
  defaultAuthor = '',
  onSubmit = () => {},
  onCancel = () => {},
  submitting = false,
  cover = null,
  onDelete = null,
  coverDirty = false,
  defaultValues = {},
  serverErrors = EMPTY_SERVER_ERRORS,
  onDraft = null,
  allowCleanSubmit = false,
  onCoverUpload = () => {},
}) {
  const isEdit = Boolean(initialBook);
  const [title, setTitle] = useState(initialBook?.TITLE ?? defaultValues.TITLE ?? '');
  const [authorNm, setAuthorNm] = useState(initialBook?.AUTHOR_NM ?? defaultValues.AUTHOR_NM ?? defaultAuthor);
  const [genre, setGenre] = useState(initialBook?.GENRE ?? defaultValues.GENRE ?? '');
  const [content, setContent] = useState(initialBook?.CONTENT ?? defaultValues.CONTENT ?? '');
  const [errors, setErrors] = useState({});
  const [confirmingLeave, setConfirmingLeave] = useState(false); // '나갈까요?' 확인창 열림 여부
  const [dismissedServerErrors, setDismissedServerErrors] = useState({});
  const coverFileInput = useRef(null);
  const [coverUploadError, setCoverUploadError] = useState('');
  const [isCoverDragging, setIsCoverDragging] = useState(false);

  const readCoverFile = (file) => {
    setCoverUploadError('');
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif', 'image/bmp'].includes(file.type)) {
      setCoverUploadError('PNG, JPG, WebP, GIF, AVIF, BMP 이미지 파일을 선택해 주세요.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCoverUploadError('이미지 파일은 5MB 이하만 업로드할 수 있어요.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onCoverUpload(String(reader.result));
    reader.onerror = () => setCoverUploadError('이미지 파일을 읽지 못했어요. 다시 시도해 주세요.');
    reader.readAsDataURL(file);
  };
  const normalizedServerErrors = Object.fromEntries(
    Object.entries(serverErrors ?? {}).map(([field, message]) => [field.toLowerCase(), message]),
  );
  const fieldError = (field) => errors[field] || (
    dismissedServerErrors[field] ? undefined : normalizedServerErrors[field]
  );

  // 입력하면 그 칸의 오류 문구만 바로 지움
  const clearError = (field) => {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setDismissedServerErrors((prev) => ({ ...prev, [field]: true }));
  };

  // 유효성 검사: 제목·장르·책 소개는 필수 (공백만 입력도 안 됨)
  const validate = () => {
    const next = {};
    if (!title.trim()) next.title = '제목을 입력해 주세요.';
    if (!genre) next.genre = '장르를 선택해 주세요.';
    if (!content.trim()) next.content = '책 소개를 입력해 주세요.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // [임시저장] 임시저장은 제목만 필수 (목록에서 어떤 책인지 알아볼 수 있어야 하므로)
  const validateDraft = () => {
    const next = {};
    if (!title.trim()) next.title = '임시저장하려면 제목을 입력해 주세요.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // 처음 값과 지금 값이 하나라도 다르면 "고친 게 있음"
  const initial = {
    title: initialBook?.TITLE ?? '',
    authorNm: initialBook?.AUTHOR_NM ?? defaultAuthor,
    genre: String(initialBook?.GENRE ?? ''),
    content: initialBook?.CONTENT ?? '',
  };
  const isDirty =
    title !== initial.title ||
    authorNm !== initial.authorNm ||
    String(genre) !== initial.genre ||
    content !== initial.content || coverDirty;

  // [임시저장] 고친 게 있는데 새로고침·탭 닫기를 하면 브라우저가 한 번 물어봄
  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  // 취소: 고친 게 있을 때만 확인창을 띄워 한 번 물어봄 (고친 게 없으면 바로 나감)
  const handleCancel = () => {
    if (isDirty) {
      setConfirmingLeave(true);
      return;
    }
    onCancel();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setDismissedServerErrors({});
    onSubmit({
      TITLE: title.trim(),
      AUTHOR_NM: authorNm.trim(),
      GENRE: Number(genre),
      CONTENT: content.trim(),
    });
  };

  // [임시저장] 비어 있는 장르는 null로 보냄 (서버가 작성중이면 비어 있어도 저장)
  const handleDraft = () => {
    if (!validateDraft()) return;
    onDraft({
      TITLE: title.trim(),
      AUTHOR_NM: authorNm.trim(),
      GENRE: genre ? Number(genre) : null,
      CONTENT: content.trim(),
    });
  };

  return (
    <form className="book-form" onSubmit={handleSubmit} noValidate>
      <div className="book-form-card">
        <section className="book-form-fields">
          <h2 className="book-form-section">기본 정보</h2>

          <div className="book-form-label-row">
            <label className="book-form-label" htmlFor="book-title">
              제목 <span className="book-form-required">*</span>
            </label>
            {fieldError('title') && <span className="book-form-error">{fieldError('title')}</span>}
          </div>
          <input
            id="book-title"
            className="book-form-input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError('title');
            }}
            placeholder="도서 제목을 입력하세요 (100자 이내)"
            maxLength={TITLE_MAX}
            aria-invalid={Boolean(fieldError('title'))}
          />

          <div className="book-form-row">
            <div>
              <label className="book-form-label" htmlFor="book-author">저자</label>
              <input
                id="book-author"
                className="book-form-input"
                value={authorNm}
                onChange={(e) => setAuthorNm(e.target.value)}
                placeholder="저자명을 입력하세요"
              />
            </div>
            <div>
              <div className="book-form-label-row">
                <label className="book-form-label" htmlFor="book-genre">
                  장르 <span className="book-form-required">*</span>
                </label>
                {fieldError('genre') && <span className="book-form-error">{fieldError('genre')}</span>}
              </div>
              <select
                id="book-genre"
                className="book-form-input"
                value={genre}
                onChange={(e) => {
                  setGenre(e.target.value);
                  clearError('genre');
                }}
                aria-invalid={Boolean(fieldError('genre'))}
              >
                <option value="">장르를 선택하세요</option>
                {genres.map((g) => (
                  <option key={g.ID} value={g.ID}>{g.GENRE_NM}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="book-form-label-row">
            <label className="book-form-label" htmlFor="book-content">
              책 소개 <span className="book-form-required">*</span>
            </label>
            {fieldError('content') && <span className="book-form-error">{fieldError('content')}</span>}
          </div>
          <textarea
            id="book-content"
            className="book-form-input book-form-textarea"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              clearError('content');
            }}
            placeholder="도서 내용을 입력하세요"
            rows={6}
            maxLength={CONTENT_MAX}
            aria-invalid={Boolean(fieldError('content'))}
          />
          <p className="book-form-count">{content.length} / {CONTENT_MAX}자</p>
        </section>

        <section
          className={`book-form-cover${isCoverDragging ? ' is-cover-dragging' : ''}`}
          onDragEnter={(event) => { event.preventDefault(); setIsCoverDragging(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsCoverDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setIsCoverDragging(false);
            readCoverFile(event.dataTransfer.files?.[0]);
          }}
        >
          <div className="book-form-cover-heading">
            <h2 className="book-form-section">표지 이미지</h2>
            <button type="button" className="book-form-upload" onClick={() => coverFileInput.current?.click()}>
              파일 업로드
            </button>
            <input
              ref={coverFileInput}
              className="book-form-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
              onChange={(event) => {
                readCoverFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
          {coverUploadError && <p className="book-form-upload-error" role="alert">{coverUploadError}</p>}
          {typeof cover === 'function'
            ? cover({ TITLE: title, AUTHOR_NM: authorNm, GENRE: Number(genre), CONTENT: content })
            : cover ?? (
            <div className="book-form-cover-box book-form-cover-empty">
              <strong>등록된 표지가 없어요</strong>
              <span>등록 후 AI 표지를 만들 수 있어요.</span>
            </div>
          )}
        </section>
      </div>

      <div className="book-form-actions">
        {onDelete && (
          <button
            type="button"
            className="book-form-button book-form-delete"
            onClick={onDelete}
            disabled={submitting}
          >
            삭제
          </button>
        )}
        <button type="button" className="book-form-button book-form-cancel" onClick={handleCancel}>
          취소
        </button>
        {onDraft && (
          <button
            type="button"
            className="book-form-button book-form-draft"
            onClick={handleDraft}
            disabled={submitting}
          >
            임시저장
          </button>
        )}
        <button
          type="submit"
          className="book-form-button book-form-submit"
          disabled={submitting || (isEdit && !isDirty && !allowCleanSubmit)}
          title={isEdit && !isDirty && !allowCleanSubmit ? '바뀐 내용이 없어요' : undefined}
        >
          {submitting ? '저장 중…' : isEdit ? '저장' : '등록'}
        </button>
      </div>

      {/* 나가기 확인창: [취소]는 계속 작성, [나가기]는 작성 내용 버리고 나감 */}
      {confirmingLeave && (
        <MessageDialog
          message="작성 중인 내용이 사라져요. 나갈까요?"
          confirmText="나가기"
          onClose={() => setConfirmingLeave(false)}
          onConfirm={() => { setConfirmingLeave(false); onCancel(); }}
        />
      )}
    </form>
  );
}

export default BookForm;
