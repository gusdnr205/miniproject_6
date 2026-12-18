import BookCard from '../BookCard';
import { useRemoteResource } from '../../hooks/useRemoteResource';
import ResourceState from './ResourceState';

export default function RelatedBooks({ model }) {
  const { selection: { activeWord } } = model.state;
  const resource = useRemoteResource(activeWord ? `/api/insights/books?keyword=${encodeURIComponent(activeWord)}` : null);
  const items = resource.data?.items ?? [];
  return <section className="kd-related">
    <div className="kd-section-heading"><h2>선택 키워드의 관련 도서</h2>{activeWord && <span>‘{activeWord}’</span>}</div>
    {!activeWord ? <p className="kd-state">키워드를 선택하거나 ‘관련 도서 보기’를 눌러보세요.</p> : (
      <ResourceState resource={resource}>
        <ul className="kd-related-grid">{items.map(item => <BookCard key={item.id}
          book={{ ID: item.id, TITLE: item.title, AUTHOR_NM: item.author, COVER_IMAGE_URL: item.coverUrl }}
          metaText="정보나루에서 도서 보기 ↗" href={item.url} />)}</ul>
        {!items.length && <p className="kd-state">이 키워드에 일치하는 도서가 없어요.</p>}
      </ResourceState>
    )}
    <p className="kd-note">정보나루의 키워드 검색 결과로, 월별 키워드 추출에 사용된 원본 도서 목록과는 다릅니다. 표지 이미지는 화면에만 표시합니다.</p>
  </section>;
}
