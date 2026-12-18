# 키워드 탐색

경로: `/books/keywords` (상단 메뉴의 **키워드 탐색**).

1. YES24 종합 베스트셀러 10권을 5초 간격으로 자동 표시합니다. 마우스·키보드 포커스, 비활성 탭에서는 정지하며 수동 이동과 일시정지를 지원합니다.
2. 정보나루의 `monthlyKeywords`로 직전월까지의 키워드를 조회합니다. 가중치 내림차순 순위를 유지하며 검색·가나다순·더 보기를 지원합니다.
3. 내 책 제목·장르·소개를 입력하고 최대 5개 키워드를 선택하면 수정 가능한 표지 프롬프트가 열립니다.
4. **AI 표지 생성으로 이어가기**는 기존 `ImgGeneratorTab`을 사용합니다. 선택한 텍스트 키워드와 내 책 정보만 전달하며 외부 도서 표지는 AI에 전달하지 않습니다. OpenAI 키는 기존 입력란에 직접 입력합니다.
5. 생성된 표지를 적용하고 **이 표지로 도서 등록**을 누르면 기존 등록 폼에 제목·내용·장르·표지가 채워집니다. 로그인하지 않았다면 JWT 로그인 후 작성 내용이 이어집니다.

관련 도서 영역과 조회 버튼은 현재 JSX 주석으로 비활성화되어 있으며 관련 도서 API를 호출하지 않습니다. 다시 활성화하면 `srchBooks` 검색 결과를 표시하며, 월별 키워드를 추출한 원본 도서 목록을 의미하지 않습니다. TF-IDF 가중치는 클릭률·판매 성과가 아닙니다.

## 실행

백엔드에서 `config/api-keys.properties`에 키를 설정하고 IntelliJ 또는 `gradlew.bat bootRun`으로 실행한 뒤, 프론트에서 `npm install`, `npm run dev`를 실행합니다. `.env.local`에 `VITE_API_URL=http://localhost:8080`을 설정합니다. 프론트에 YES24·정보나루 인증키를 넣지 않습니다.

현재 화면은 Spring Boot의 `/api/insights/bestsellers`, `/api/insights/keywords?month=YYYY-MM`을 호출합니다. `/api/insights/books?keyword=...`는 관련 도서 영역을 다시 활성화할 때만 호출합니다. 외부 API 오류 시 해당 영역에서 재시도할 수 있습니다.

## 프론트 구성

- `pages/KeywordDiscoveryPage.jsx`: 페이지 배치와 컴포넌트 조합.
- `components/BestsellerCarousel.jsx`: Swiper React의 자동 넘김·스와이프·반복·탐색·페이지 표시 사용.
- `components/keyword-discovery/`: 필터, 키워드 순위/카드, 관련 도서, 책 입력/선택 목록, 프롬프트 창, 이미지 생성 연결을 역할별로 분리.
- `hooks/useKeywordDiscoveryModel.js`: 하나의 객체형 `useState`에서 `filters`, `selection`, `draft`, `prompt`, `generator`를 관리. `{state, actions}` 객체를 반환하며 reducer·dispatch·액션 타입은 사용하지 않음.
- `KeywordDiscoveryPage`에서 이 훅을 한 번 호출하고 필요한 하위 컴포넌트에 `model` 객체를 전달. Context·Provider 없이 페이지 안에서만 상태를 공유.
- `hooks/useRemoteResource.js`: 각 영역의 API 요청·취소·로딩·오류·재시도를 독립적으로 관리.
- `styles/KeywordDiscoveryPage.css`: 이번 기능의 스타일. 페이지·컴포넌트 폴더에 별도 CSS를 두지 않음.

새로고침하거나 탐색 페이지를 벗어나면 이 페이지의 상태는 초기화됩니다. 도서 등록으로 이어갈 때는 기존 라우터의 작성 초안 전달 방식을 사용합니다.
