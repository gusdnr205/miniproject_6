import { useEffect, useRef } from 'react';
import { useRemoteResource } from '../../hooks/useRemoteResource';

export default function CoverBookFields({ model }) {
  const { draft: { book }, selection: { titleFocusRequest } } = model.state;
  const { actions } = model;
  const genres = useRemoteResource('/genre');
  const titleInput = useRef(null);
  useEffect(() => { if (titleFocusRequest) titleInput.current?.focus(); }, [titleFocusRequest]);
  const update = field => event => actions.updateDraft({ book: { [field]: event.target.value } });
  const changeGenre = event => {
    const genre = (genres.data ?? []).find(item => String(item.ID) === event.target.value);
    actions.updateDraft({ book: { GENRE: event.target.value }, genreName: genre?.GENRE_NM ?? '' });
  };
  return <>
    <label>내 책 제목<input ref={titleInput} value={book.TITLE} onChange={update('TITLE')} maxLength={100} placeholder="책 제목을 입력하세요" /></label>
    <label>저자<input value={book.AUTHOR_NM} onChange={update('AUTHOR_NM')} maxLength={100} placeholder="저자명 (선택)" /></label>
    <label>내 책의 장르
      <select aria-label="내 책의 장르" value={book.GENRE} onChange={changeGenre} disabled={genres.loading}>
        <option value="">장르 선택</option>
        {(genres.data ?? []).map(genre => <option key={genre.ID} value={genre.ID}>{genre.GENRE_NM}</option>)}
      </select>
    </label>
    {genres.error && <div role="alert" className="kd-notice">
      <p>장르 목록을 불러오지 못했어요.</p><button onClick={genres.reload}>장르 다시 불러오기</button>
    </div>}
    <label>어떤 이야기인가요?<textarea value={book.CONTENT} onChange={update('CONTENT')} maxLength={1000} rows={4} placeholder="내 책의 내용을 짧게 알려주세요" /></label>
  </>;
}
