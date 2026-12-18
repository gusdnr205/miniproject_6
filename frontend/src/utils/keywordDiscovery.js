export function previousMonth(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit',
  }).formatToParts(now).map(p => [p.type, p.value]));
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 2, 1)).toISOString().slice(0, 7);
}

export function buildCoverPrompt(book, selected, genreName) {
  return `도서 제목: ${book.TITLE.trim()}
저자: ${book.AUTHOR_NM.trim()}
장르: ${genreName}
책 소개: ${book.CONTENT.trim()}

관심 키워드: ${selected.map(item => item.word).join(', ')}

이 키워드 중 내 책의 내용과 어울리는 의미를 골라 독창적인 책표지 콘셉트를 만들어 주세요. 키워드를 글자로 나열하지 말고 색감, 빛, 구도, 상징적인 사물과 장면으로 해석해 주세요. 서로 무관한 키워드를 억지로 모두 표현하지 말고 책의 줄거리를 우선해 주세요.
세로형 2:3 앞표지 한 장, 작은 썸네일에서도 명확한 시각적 중심, 제목과 저자를 위한 여백. 기존 도서 표지를 복제하거나 참고 이미지로 사용하지 않습니다.

참고: 도서관 정보나루 월별 키워드 (${selected.map(item => `${item.word}: ${item.month}`).join(', ')}). 키워드 가중치는 CTR·판매 성과를 의미하지 않습니다.`;
}
