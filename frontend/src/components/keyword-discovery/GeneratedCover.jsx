import { useNavigate } from 'react-router';
import ImageWithDownload from '../ImgGeneratorDownload';

export default function GeneratedCover({ model }) {
  const { draft, selection, prompt } = model.state;
  const navigate = useNavigate();
  if (!draft.image) return null;
  function register() {
    const coverDraft = {
      book: { ...draft.book, GENRE: Number(draft.book.GENRE) }, image: draft.image,
      keywords: selection.items.map(item => item.word), prompt: prompt.text,
    };
    let user;
    try { user = JSON.parse(localStorage.getItem('loginUser') || 'null'); } catch { user = null; }
    if (user?.id && localStorage.getItem('token')) navigate('/books/new', { state: { coverDraft } });
    else navigate('/login', { state: { returnTo: '/books/new', coverDraft } });
  }
  return <div className="kd-generated">
    <ImageWithDownload imageUrl={draft.image} fileName="my-keyword-cover.png" />
    <button className="kd-button" onClick={register}>이 표지로 도서 등록 →</button>
  </div>;
}
