import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Navigation, Pagination } from 'swiper/modules';
import ResourceState from './keyword-discovery/ResourceState';
import 'swiper/css';
import 'swiper/css/a11y';
import 'swiper/css/pagination';

const modules = [Autoplay, Navigation, Pagination, A11y];
const autoplay = { enabled: false, delay: 5000, disableOnInteraction: false };
const a11y = { prevSlideMessage: '이전 베스트셀러', nextSlideMessage: '다음 베스트셀러',
  paginationBulletMessage: '{{index}}번 베스트셀러', slideLabelMessage: '{{index}} / {{slidesLength}}' };

function BestsellerSlides({ books }) {
  const id = `bestsellers-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const slider = useRef(null);
  const [playback, setPlayback] = useState(() => ({
    index: 0, ready: false, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    focused: false, hovered: false, visible: !document.hidden,
  }));
  const update = useCallback(patch => setPlayback(value => (
    Object.entries(patch).every(([key, next]) => Object.is(value[key], next)) ? value : { ...value, ...patch }
  )), []);
  const options = useMemo(() => ({
    navigation: { prevEl: `#${id}-prev`, nextEl: `#${id}-next` },
    pagination: { el: `#${id}-pagination`, clickable: true,
      renderBullet: (index, className) => `<button type="button" class="${className}" aria-label="${index + 1}번 베스트셀러"></button>` },
  }), [id]);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const visibility = () => setPlayback(value => ({ ...value, visible: !document.hidden }));
    const motion = () => setPlayback(value => ({ ...value, playing: !media.matches }));
    document.addEventListener('visibilitychange', visibility);
    media.addEventListener('change', motion);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      media.removeEventListener('change', motion);
    };
  }, []);

  useEffect(() => {
    const swiper = slider.current;
    if (!swiper || swiper.destroyed) return;
    const shouldPlay = playback.playing && !playback.focused && !playback.hovered && playback.visible && books.length > 1;
    if (shouldPlay && !swiper.autoplay.running) swiper.autoplay.start();
    else if (!shouldPlay && swiper.autoplay.running) swiper.autoplay.stop();
  }, [playback.ready, playback.playing, playback.focused, playback.hovered, playback.visible, books.length]);

  return <div onMouseEnter={() => update({ hovered: true })} onMouseLeave={() => update({ hovered: false })}
    onFocusCapture={() => update({ focused: true })}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) update({ focused: false }); }}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.key === 'ArrowLeft') slider.current?.slidePrev();
        else slider.current?.slideNext();
      }
    }}>
    <Swiper className="kd-swiper" modules={modules}
      slidesPerView={1} speed={450} loop={books.length > 1}
      autoplay={autoplay} navigation={options.navigation} pagination={options.pagination} a11y={a11y}
      onSwiper={swiper => { slider.current = swiper; update({ ready: true }); }}
      onSlideChange={swiper => update({ index: swiper.realIndex })}>
      {books.map(book => <SwiperSlide key={book.id}>
        <div className="kd-slide">
          <div className="kd-slide-copy">
            <p className="kd-rank">BEST {String(book.rank).padStart(2, '0')}</p>
            <h2>{book.title}</h2><p className="kd-slide-author">{book.author}</p><p>{book.publisher}</p>
            {book.url && <a className="kd-source-link" href={book.url} target="_blank" rel="noreferrer">YES24에서 도서 살펴보기 ↗</a>}
          </div>
          {book.coverUrl ? <img className="kd-slide-cover" src={book.coverUrl} alt={`${book.title} 표지`} referrerPolicy="no-referrer"
            onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
            : <div className="kd-slide-cover kd-cover-empty">{book.title}</div>}
        </div>
      </SwiperSlide>)}
      <div className="kd-carousel-bottom" slot="container-end">
        <div id={`${id}-pagination`} className="kd-dots kd-swiper-pagination" />
        <div className="kd-slide-controls">
          <span>{playback.index + 1} / {books.length}</span>
          <button id={`${id}-prev`} aria-label="이전 베스트셀러">←</button>
          <button aria-label={playback.playing ? '자동 넘김 일시정지' : '자동 넘김 재생'} onClick={() => update({ playing: !playback.playing })}>
            {playback.playing ? 'Ⅱ' : '▶'}
          </button>
          <button id={`${id}-next`} aria-label="다음 베스트셀러">→</button>
        </div>
      </div>
    </Swiper>
  </div>;
}

export default function BestsellerCarousel({ resource }) {
  const books = resource.data?.items ?? [];
  return <section className="kd-bestseller" aria-labelledby="bestseller-heading" aria-roledescription="캐러셀">
    <div className="kd-carousel-heading">
      <div><p className="kd-eyebrow">YES24 BESTSELLERS</p><h1 id="bestseller-heading">지금, 독자가 고른 책</h1></div>
    </div>
    <ResourceState resource={resource} className="kd-carousel-state">
      {books.length ? <BestsellerSlides books={books} /> : <div className="kd-carousel-state">표시할 베스트셀러가 없어요.</div>}
    </ResourceState>
  </section>;
}
