# 북커버 AI — 창작자를 위한 도서 관리·AI 표지 생성 서비스

> 도서 정보와 독자 관심 키워드로 표지 콘셉트를 만들고, AI로 생성한 표지를 도서와 함께 관리하는 웹 애플리케이션입니다.

KT AIVLE School AI 미니프로젝트 5차 · 2반 5조 · 6명

프론트엔드·백엔드 통합 README입니다. 2026-12-09 최종 제출용으로 현행화했습니다. 기준 커밋은 Frontend `3c071c1`, Backend `b4e9434`이며 회원가입·마이페이지·이미지 업로드·예외 처리·167개 테스트 보강까지 main에 반영했습니다.

## 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [기술 스택](#2-기술-스택)
3. [실행 방법](#3-실행-방법)
4. [API 명세](#4-api-명세)
5. [R&R — 역할 및 업무 분담](#5-rr--역할-및-업무-분담)
6. [트러블슈팅](#6-트러블슈팅)
7. [주요 구현 결과](#7-주요-구현-결과)

## 1. 프로젝트 개요

### 배경과 목표

창작자가 독자의 관심을 끌 수 있는 책표지를 만들도록 돕는 서비스입니다. 책의 내용과 어울리는 키워드를 선택하고 AI 표지 생성 프롬프트로 연결하며, 생성된 표지를 도서 정보와 함께 관리합니다.

4차 프로젝트의 React 화면·데이터 구조를 활용하고, json-server 기반 API를 Spring Boot·JPA·H2 기반 API로 이관했습니다. 기본 CRUD에 회원가입·마이페이지, JWT 인증·인가, API 키 암호화 저장, 비밀번호 재설정, 임시저장, 이미지 업로드, 오프라인 조회와 키워드 탐색을 추가했습니다.

### 사용자 흐름

1. 로그인 후 제목·저자·장르·책 소개를 입력합니다.
2. 직접 키워드를 입력하거나 키워드 탐색 화면에서 정보나루 월별 키워드를 선택합니다.
3. 책 정보와 키워드로 프롬프트를 구성하고 OpenAI로 표지를 생성합니다.
4. 현재·신규 표지를 비교하고 다운로드·적용한 뒤 도서를 저장합니다.
5. 작성 중에는 제목만으로 임시저장하고 나중에 이어서 작성합니다.

YES24 베스트셀러·정보나루 키워드는 표지 기획의 참고 자료입니다. 키워드 가중치는 CTR·판매량·판매 전환율을 의미하지 않으며, 실제 독자 반응을 수집하는 A/B 테스트는 구현하지 않았습니다.

| 구분 | 저장소 | 역할 |
| --- | --- | --- |
| Frontend | [miniproject_4](https://github.com/gusdnr205/miniproject_4) | React 화면, 공통 요청, AI 표지 생성, 키워드 탐색 |
| Backend | [miniproject_5_backend](https://github.com/gusdnr205/miniproject_5_backend) | CRUD, JWT 인증·인가, DB, 외부 도서 API |

```text
브라우저 · React (5173)
 ├─ Spring Boot (8080)
 │   ├─ Controller → Service → Repository → H2 파일 DB
 │   ├─ LoginFilter → JWT 검증 → BookService 권한 검사
 │   └─ InsightsService → YES24 / 도서관 정보나루
 ├─ OpenAI API → 키워드 추출 / 표지 생성·수정
 └─ IndexedDB → 도서·표지 오프라인 캐시
```

## 2. 기술 스택

| 영역 | 기술 | 용도 |
| --- | --- | --- |
| Frontend | React 19, JavaScript / JSX | 컴포넌트 기반 화면 |
| 라우팅·빌드 | React Router 7, Vite 8, npm | 화면 전환·개발 서버·빌드 |
| UI | CSS, Swiper 14, HTML dialog | 반응형 UI·자동 슬라이드·공통 알림창 |
| 통신·상태 | Fetch API, 커스텀 훅, useState | 공통 요청·객체 상태 관리 |
| 브라우저 저장소 | localStorage, IndexedDB | 로그인 정보·JWT, 도서·표지 캐시 |
| Backend | Java 17, Spring Boot 4.2.0 | REST API |
| 데이터 접근 | Spring Data JPA, JPQL, Hibernate | CRUD·복합 필터·정렬·트랜잭션 |
| DB | H2 파일 DB | 데이터 유지·H2 콘솔 |
| 검증·생산성 | Jakarta Validation, Lombok | 입력 검증·반복 코드 간소화 |
| 인증·암호화 | JJWT 0.13.0, Servlet Filter, PBKDF2, AES-256-GCM | JWT 검증, 비밀번호 해시, 사용자 API 키 암호화 |
| 메일 | Spring Boot Mail, Gmail SMTP | 비밀번호 재설정 코드 발송 |
| 외부 데이터 | YES24 Open API, 도서관 정보나루 | 베스트셀러·월별 키워드·관련 도서 |
| AI | OpenAI 이미지 API / Chat Completions | 표지 생성·수정·키워드 추출 |
| 검증·협업 | Gradle Wrapper 9.9.3, JUnit, Mockito, Postman, Git / GitHub | 자동·수동 검증·PR 협업 |

json-server는 개발 의존성과 과거 데이터 예제로 남아 있으며, 현재 통합 서비스의 API 서버는 Spring Boot입니다.

## 3. 실행 방법

### 3.1 사전 준비·소스 받기

- JDK 17, Node.js 및 npm, Git
- IDE: IntelliJ IDEA 등 Gradle 프로젝트 지원 도구
- 외부 기능 사용 시 YES24·도서관 정보나루·OpenAI API 키

제출 ZIP을 풀었다면 `Backend/`와 `Frontend/`가 각각 저장소 루트입니다. 아래 명령의 저장소 이름 대신 해당 폴더에서 실행하면 됩니다.

```powershell
git clone https://github.com/gusdnr205/miniproject_5_backend.git
git clone https://github.com/gusdnr205/miniproject_4.git
```

### 3.2 백엔드 설정·실행

백엔드 루트에서 예제 파일을 복사합니다.

```powershell
cd miniproject_5_backend
Copy-Item config/api-keys.properties.example config/api-keys.properties
```

`config/api-keys.properties`에 발급받은 키를 입력합니다.

```properties
external-api.yes24.api-key=YOUR_YES24_API_KEY
external-api.data4library.api-key=YOUR_DATA4LIBRARY_API_KEY
```

`src/main/resources/application.yaml`에서 다음 설정으로 불러옵니다.

```yaml
spring:
  config:
    import: optional:file:./config/api-keys.properties
```

`./`는 실행 작업 디렉터리 기준입니다. 백엔드 루트에서 실행하고 IntelliJ의 Working directory도 같은 위치로 설정합니다. `optional`이므로 파일이 없어도 서버는 켜지며, 키가 없는 외부 데이터 요청만 503을 반환합니다. 실제 키 파일은 Git 제외 대상이며, 공유하는 예제 파일에는 키를 넣지 않습니다. 바탕화면 파일은 사용하지 않습니다.

서버 실행 전 **APP_CRYPTO_KEY 설정이 필수**입니다. 사용자 OpenAI 키를 암호화하는 서버 키이며, OpenAI·YES24·정보나루 키와는 다른 값입니다. `.env`는 Spring Boot가 자동으로 읽지 않으므로 아래처럼 환경변수로 불러옵니다.

Windows PowerShell에서 최초 한 번 생성합니다. 기존 `.env`와 키는 덮어쓰지 않습니다.

```powershell
if (-not (Test-Path .env)) {
    $cryptoBytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($cryptoBytes)
    $cryptoKey = [Convert]::ToBase64String($cryptoBytes)
    "APP_CRYPTO_KEY=$cryptoKey" | Set-Content .env -Encoding utf8
}
```

이후 실행할 때마다 같은 키를 불러옵니다.

```powershell
$entries = @(Get-Content .env | Where-Object { $_ -match '^APP_CRYPTO_KEY=' })
if ($entries.Count -ne 1) { throw '.env에 APP_CRYPTO_KEY를 한 개 설정해 주세요.' }
$env:APP_CRYPTO_KEY = ($entries[0] -split '=', 2)[1].Trim()
.\gradlew.bat bootRun
```

기존 `.env`에 키가 없거나 비어 있다면 32바이트 Base64 키를 생성해 직접 설정합니다. 같은 DB를 사용하는 동안 키를 바꾸면 저장된 사용자 API 키를 복호화할 수 없으므로 키는 유지합니다.

macOS / Linux에서는 최초 한 번 `.env`에 `APP_CRYPTO_KEY=$(openssl rand -base64 32)` 형식으로 생성한 값을 저장한 후, 매 실행 시 `set -a; source .env; set +a; ./gradlew bootRun`을 사용합니다. `.env`에는 실제 Base64 값이 들어 있어야 하며 서버를 켤 때마다 생성 명령을 반복하지 않습니다.

IntelliJ에서는 Gradle 프로젝트로 열고 Project SDK·Gradle JVM을 JDK 17로 설정합니다. Run Configuration의 Working directory를 백엔드 루트로 지정하고 Environment variables에 `APP_CRYPTO_KEY=<동일한 키>`를 넣은 뒤 `BookappApplication`을 실행합니다.

비밀번호 재설정 메일을 실제로 보내려면 다음 환경변수를 추가합니다.

| 환경변수 | 설명 | 필수 여부 |
| --- | --- | --- |
| `APP_CRYPTO_KEY` | 32바이트 Base64 AES 키 | 서버 기동 필수 |
| `MAIL_USERNAME` | 발신 Gmail 계정 | 메일 사용 시 필수 |
| `MAIL_PASSWORD` | 해당 계정의 앱 비밀번호 | 메일 사용 시 필수 |
| `JWT_SECRET` | JWT 서명 키 | 실습용 기본값 제공, 배포 시 별도 설정 |

메일 설정이 없어도 서버·회원가입·로그인·도서·API 키 관리는 동작합니다. 등록 계정으로 비밀번호 재설정 메일을 요청하면 메일 미설정 시 502를 반환합니다. 메일 테스트는 실제 발송 없이 Mock으로 검증했습니다.

| 항목 | 값 |
| --- | --- |
| API | `http://localhost:8080` |
| H2 콘솔 | `http://localhost:8080/h2-console` |
| JDBC URL | `jdbc:h2:file:./data/bookdb` |
| DB 계정 | `sa` / `1234` (실습용) |
| 스키마 정책 | `ddl-auto: update` |

파일 DB는 `data/`에 저장되어 재시작 후에도 유지됩니다. 테이블이 비어 있을 때 예제 도서 3권·계정 2개·장르 29개를 초기화합니다.

| 샘플 ID | 비밀번호 | 권한 |
| --- | --- | --- |
| `admin` | `admin1234` | `ADMIN` |
| `user` | `user9876` | `USER` |

비밀번호는 PBKDF2 해시로 저장·비교합니다. 과거 평문 계정은 로그인 성공 시 해시로 전환되며, 제출본에는 개인 로컬 DB가 포함되지 않아 첫 실행 시 샘플 계정이 생성됩니다.

### 3.3 프론트엔드 설정·실행

새 터미널에서 프론트엔드 루트로 이동합니다.

```powershell
cd miniproject_4
npm ci
Copy-Item .env.example .env
```

`.env`:

```dotenv
VITE_API_URL=/api
```

```powershell
npm run dev
```

`http://localhost:5173`에 접속합니다. 프론트는 모든 API를 상대 경로 `/api`로 요청하고, 개발 중에는 Vite 프록시(`vite.config.js`), 배포 시에는 nginx가 앞의 `/api`를 떼어 `http://localhost:8080`으로 넘깁니다(예: `/api/books` → `/books`). `.env` 변경 시 Vite를 재시작합니다. 통합 실행에는 `npm run dev:api`가 필요하지 않습니다.

OpenAI 키는 회원가입 또는 마이페이지에서 선택적으로 등록합니다. 등록된 키는 서버 DB에 AES-GCM으로 암호화해 저장하고, 표지 생성 창을 열면 JWT로 본인 키를 조회해 자동 입력합니다. 키 미등록 시 오류 없이 직접 입력할 수 있으며, 브라우저에서 OpenAI를 직접 호출합니다. YES24·정보나루 서버 키와는 별개입니다.

### 3.4 빌드·검증

```powershell
# Backend 루트
.\gradlew.bat test bootJar

# Frontend 루트
npm run build
npm run lint
```

백엔드 테스트 보고서: `build/reports/tests/test/index.html` / 프론트 빌드 결과: `dist/`. 통합 테스트는 별도의 H2 메모리 DB와 테스트용 암호화 키를 사용하므로 실제 `.env` 없이도 테스트할 수 있습니다. JaCoCo 보고서는 `build/reports/jacoco/test/html/index.html`에 생성됩니다.

## 4. API 명세

### 4.1 공통 규칙·인증

- 기본 주소: `http://localhost:8080`
- JSON 요청: `Content-Type: application/json`
- 도서·회원·장르 JSON은 기존 프론트와 맞춘 대문자 필드, 인사이트 응답은 소문자 camelCase를 사용합니다.
- 도서·장르·인사이트 조회, 회원가입·비밀번호 재설정은 인증 없이 접근합니다. 도서 등록·수정·삭제 및 모든 `/users/me` API는 JWT가 필요합니다.

```http
Authorization: Bearer <로그인 응답의 token>
```

JWT의 `sub`는 로그인 ID, `role`은 `ADMIN` 또는 `USER`, 유효시간은 1시간입니다. 필터가 인증을 검사하고, 서비스가 DB 작성자와 토큰 ID를 비교해 인가를 검사합니다. 서버 조회 API에는 작성자별 접근 제한이 없으며, 프론트가 일반 사용자의 본인 목록을 요청합니다.

### 4.2 엔드포인트

| Method | 경로 | 기능 | 인증·권한 | 성공 |
| --- | --- | --- | --- | --- |
| POST | `/login` | 로그인·JWT 발급 | 불필요 | 200, 로그인 응답 |
| GET | `/users/exists?ID=아이디` | 아이디 중복 확인 | 불필요 | 200, `{AVAILABLE}` |
| POST | `/users` | 회원가입 | 불필요 | 201, `{ID, USER_NM}` |
| POST | `/password-reset/request` | 재설정 인증코드 발송 | 불필요 | 200, 안내 메시지 |
| POST | `/password-reset/confirm` | 인증코드 확인·비밀번호 재설정 | 불필요 | 200, 안내 메시지 |
| GET | `/users/me` | 내 정보 조회 | JWT | 200, 내 정보 |
| PATCH | `/users/me` | 내 정보·비밀번호 변경 | JWT | 200, 수정된 내 정보 |
| GET | `/users/me/api-key` | 내 API 키 조회·자동 입력 | JWT | 200, `{API_KEY}`; no-store |
| PUT | `/users/me/api-key` | API 키 등록·변경 | JWT | 200, 내 정보(키 마스킹) |
| DELETE | `/users/me/api-key` | API 키 삭제 | JWT | 204, 본문 없음 |
| GET | `/books` | 목록·복합 필터·정렬 | 불필요 | 200, `Book[]` |
| GET | `/books/{id}` | 상세 | 불필요 | 200, `Book` |
| POST | `/books` | 완료 등록·임시저장 | JWT | 201, 저장된 `Book` |
| PATCH | `/books/{id}` | 부분 수정·상태 전환·표지 저장 | JWT + 작성자 | 200, 수정된 `Book` |
| DELETE | `/books/{id}` | 삭제 | JWT + 작성자 또는 ADMIN | 204, 본문 없음 |
| GET | `/genre` | 장르 목록 | 불필요 | 200, `[{ID, GENRE_NM}]` |
| GET | `/api/insights/bestsellers` | YES24 국내도서 베스트셀러 최대 10권 | 불필요 | 200, 도서 인사이트 응답 |
| GET | `/api/insights/keywords?month=YYYY-MM` | 정보나루 월별 키워드 순위 | 불필요 | 200, 키워드 응답 |
| GET | `/api/insights/books?keyword=검색어` | 정보나루 관련 도서 최대 6권 | 불필요 | 200, 도서 인사이트 응답 |
| GET | `/user?ID=아이디&PASSWORD=비밀번호` | 구형 로그인 호환용 | 불필요 | 200, `User[]`; JWT 미발급 |

수정은 ADMIN도 다른 작성자의 도서에 할 수 없습니다. 일괄 삭제는 각 ID에 DELETE 요청을 보냅니다. 구형 로그인은 비밀번호가 URL에 노출되므로 신규 화면은 POST /login을 사용합니다. 현재 main의 구형 로그인도 계정 불일치 시 401입니다.

### 4.3 로그인

```http
POST /login
Content-Type: application/json

{"ID":"admin","PASSWORD":"admin1234"}
```

```json
{
  "token": "<JWT>",
  "ID": "admin",
  "USER_NM": "관리자",
  "role": "ADMIN"
}
```

5회 실패 시 30초 대기는 프론트에서 처리하며, 서버 차원의 로그인 시도 제한과는 구분됩니다.

### 회원가입·마이페이지·비밀번호 재설정 예시

회원가입: 아이디는 영문·숫자·밑줄 4~20자, 비밀번호 8~64자, 이름 최대 50자, 이메일 필수, 서로 다른 실제 장르 ID 정확히 3개입니다. API_KEY는 생략할 수 있습니다.

```json
{
  "ID": "writer01",
  "PASSWORD": "example1234",
  "USER_NM": "작가",
  "EMAIL": "writer@example.com",
  "GENRES": [1, 2, 3]
}
```

마이페이지 응답은 `ID`, `USER_NM`, `EMAIL`, `GENRES`, `HAS_API_KEY`, `API_KEY_MASKED`, `API_KEY_UPDATED_AT`을 포함합니다. 원문 키는 본인 전용 `GET /users/me/api-key`에서만 반환하며 `Cache-Control: no-store`를 설정합니다. 키 미등록·복호화 실패 시 `API_KEY`는 빈 문자열입니다.

```json
{"CURRENT_PASSWORD":"example1234","NEW_PASSWORD":"newexample1234"}
```

위 내용을 `PATCH /users/me`로 보내 비밀번호를 변경합니다. 이름·이메일·장르는 `USER_NM`, `EMAIL`, `GENRES`로 부분 수정합니다. 키 등록·변경은 `PUT /users/me/api-key`에 `{"API_KEY":"<사용자 OpenAI 키>"}`를 보냅니다. 사용자당 키는 한 개입니다.

비밀번호 재설정은 `POST /password-reset/request`에 `{"ID":"writer01","EMAIL":"writer@example.com"}`를 보내고, 메일로 받은 코드를 `POST /password-reset/confirm`에 전달합니다.

```json
{"ID":"writer01","CODE":"123456","NEW_PASSWORD":"newexample1234"}
```

코드는 10분 유효·재발송 60초 간격·오입력 최대 5회·사용 후 폐기입니다. 예시 코드는 실제 발송 코드가 아닙니다.

### 4.4 도서 모델·임시저장

| 필드 | 형식 | 설명 |
| --- | --- | --- |
| `ID` | number | 서버 자동 생성·요청 값 무시 |
| `TITLE` | string | 필수·최대 100자 |
| `AUTHOR_NM` | string | 저자 표시 이름 |
| `AUTHOR_ID` | string | 등록 시 서버가 JWT ID로 지정 |
| `CONTENT` | string / null | 최대 1,000자·완료 저장 시 필수 |
| `GENRE` | number / null | 완료 저장 시 필수·존재하는 장르 ID |
| `COVER_IMAGE_URL` | string / null | URL 또는 base64 Data URL, DB TEXT 컬럼 |
| `STATUS` | string | `DRAFT` / `PUBLISHED`, 신규 등록에서 생략하면 `PUBLISHED` |
| `CREATED_AT`, `UPDATED_AT` | ISO 날짜·시간 문자열 | 서버 관리·요청 값 무시 |

제목만 입력하는 임시저장:

```http
POST /books
Authorization: Bearer <JWT>
Content-Type: application/json

{"TITLE":"아직 쓰는 중인 이야기","STATUS":"DRAFT"}
```

소개·장르를 채워 완료 전환:

```http
PATCH /books/4
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "CONTENT": "낯선 도시에서 자신만의 이야기를 찾는 여행자의 기록",
  "GENRE": 1,
  "STATUS": "PUBLISHED"
}
```

`PUBLISHED`에서 소개·장르가 없으면 400입니다. 표지만 변경할 때는 `{"COVER_IMAGE_URL":"data:image/png;base64,..."}`를 PATCH로 보냅니다. PATCH로 소개·저자·장르를 공백 또는 null로 보내 기존 값을 지우는 동작은 현재 지원하지 않습니다.

### 이미지 업로드·다운로드

등록·수정 화면에서 파일 업로드 버튼 또는 드래그앤드롭으로 표지를 지정할 수 있습니다. PNG·JPG·WebP·GIF·AVIF·BMP를 허용하며 최대 5MB입니다. 선택 파일은 Data URL로 읽고 도서 저장 시 `COVER_IMAGE_URL`로 함께 전송합니다. 별도의 업로드 API는 없습니다. 생성 창·상세 화면의 다운로드 버튼은 PNG로 저장합니다.

### 4.5 목록 필터·정렬

| 파라미터 | 설명 | 값 예시 |
| --- | --- | --- |
| `AUTHOR_ID` | 작성자 일치 | `user` |
| `keyword` | 제목 또는 저자 부분 일치 | `여행` |
| `GENRE` | 장르 ID | `1` |
| `CREATED_AT_gte` | 시작 시각 이후 등록, 시간대 포함 ISO 8601 | `2026-12-01T00:00:00Z` |
| `STATUS` | 작성중·완료 | `DRAFT`, `PUBLISHED` |
| `_sort` | 허용 정렬 필드 | `CREATED_AT` |
| `_order` | 정렬 방향 | `asc`, `desc` |

조건은 AND로 결합하며 기본은 ID 오름차순입니다. 프론트는 최신순을 요청한 뒤 작성중 도서를 먼저 배치합니다. 같은 시각은 ID로 2차 정렬합니다. `+09:00`의 `+`는 URL 인코딩해야 합니다.

```text
GET /books?AUTHOR_ID=user&STATUS=DRAFT&_sort=CREATED_AT&_order=desc
GET /books?keyword=여행&GENRE=1&CREATED_AT_gte=2026-12-01T00%3A00%3A00Z
```

### 4.6 인사이트·OpenAI

정보나루 키워드는 month 생략 시 한국 시간 기준 직전월을 조회하며, 허용 범위는 2020-01부터 직전월까지입니다. 중복 단어는 최대 가중치로 통합해 가중치 내림차순으로 순위를 매깁니다.

키워드 응답 구조 예시(실제 순위 데이터 아님):

```json
{
  "month": "2026-11",
  "source": "도서관 정보나루",
  "sourceUrl": "https://data4library.kr/thema/monthlyKeywords",
  "fetchedAt": "<조회 시각>",
  "items": [{"rank": 1, "word": "<키워드>", "weight": 0.0}]
}
```

베스트셀러·관련 도서는 `{source, sourceUrl, fetchedAt, items[]}`이며, 각 항목은 `{id, rank, title, author, publisher, isbn, coverUrl, url}`입니다.

- 서버 캐시: 베스트셀러 5분, 키워드·관련 도서 10분
- 관련 도서: 검색어 공백 제외 1~100자, 대출건수 내림차순
- 관련 도서 API는 구현되어 있으나 현재 화면의 관련 도서 영역은 주석 처리

| 외부 POST 호출 | 현재 코드의 모델·용도 |
| --- | --- |
| `https://api.openai.com/v1/chat/completions` | `gpt-4.1-mini` · 책 정보 기반 키워드 추출 |
| `https://api.openai.com/v1/images/generations` | `gpt-image-2` · 신규 표지 |
| `https://api.openai.com/v1/images/edits` | `gpt-image-2` · 사용자 기존 표지 수정 |

OpenAI는 프론트에서 사용자 Bearer 키로 직접 호출합니다. 선택한 정보나루 키워드는 생성 창에 전달하고 외부 베스트셀러 표지는 참고 이미지로 전달하지 않습니다.

### 4.7 오류 응답

공통 형식은 `{status, code, message, details}`입니다.

```json
{
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "입력값이 올바르지 않습니다.",
  "details": {"genre": "선택한 장르를 찾을 수 없습니다. 장르를 다시 선택해 주세요."}
}
```

| 상태 | 대표 상황·코드 |
| --- | --- |
| 400 | 입력·장르·날짜 `VALIDATION_ERROR`, 완료 필수값 `BOOK_VALIDATION_FAILED`, 인사이트 입력 `INSIGHTS_ERROR` |
| 401 | 로그인 실패 `MEMBER_NOT_FOUND`, JWT 없음·위조·만료 `SESSION_EXPIRED` |
| 403 | 권한 없음 `ACCESS_DENIED` |
| 404 | 없는 도서 `BOOK_NOT_FOUND`, 없는 경로 `NO_SUCH_PATH` |
| 405 | 지원하지 않는 메서드 `METHOD_NOT_AVAILABLE` |
| 409 | 중복 ID `DUPLICATE_ID`, 중복 이메일 `DUPLICATE_EMAIL` |
| 415 | 지원하지 않는 Content-Type `UNSUPPORTED_MEDIA_TYPE` |
| 429 | 재설정 코드 재발송 제한 `TOO_MANY_REQUESTS` |
| 502 | 외부 도서 API `INSIGHTS_ERROR`, 메일 발송 실패 `EXTERNAL_SERVICE_ERROR` |
| 503 | 외부 도서 API 키 미설정 `INSIGHTS_ERROR` |
| 500 | 미처리 서버 오류 `INTERNAL_SERVER_ERROR` |

잘못된 경로 ID·쿼리 타입은 400 VALIDATION_ERROR, 깨진 JSON·Body 누락은 400 HTTP_NOT_READABLE로 처리합니다. 예외 처리 PR에서 기존 500 응답을 400·404·405·415로 구분했습니다. 서버 검증 메시지는 프론트의 해당 입력칸 옆 또는 공통 안내 영역에 표시합니다.

## 5. R&R — 역할 및 업무 분담

| 이름 | 담당·팀 역할 | 기본 업무 | 추가 수행·개발 보고 |
| --- | --- | --- | --- |
| 정현욱 | PM / 조장 | ERD·API 정의, 저장소·PR 통합, 이슈 추적, README | YES24·정보나루, 키워드 순위·프롬프트·표지 등록 흐름 |
| 한서진 | 백엔드 개발(3) / 발표자 | BookController, CRUD, @Valid 검증, Postman | 필터 초기화, 회원가입·마이페이지, 사용자 API 키 저장·자동 입력·암호화 개발 |
| 정서윤 | 백엔드 개발(2) / 검토 담당자 | BookService, 비즈니스 로직, BookNotFoundException, @Transactional | JWT·DB role·인가, 공통 알림창, 날짜 오류 수정, 테스트 확대·성능 측정 |
| 이은주 | AI·Frontend 연동 / 서기 | 기존 프론트 분석, API 주소·필드 연동, OpenAI 흐름, E2E | JWT 로그인 연동, 오프라인 조회·이미지 출력, E2E 시연 문서 |
| 최연진 | 백엔드 개발(1) / PPT 제작자 | Book Entity·Repository, H2, Lombok | 프론트·백엔드 임시저장, 작성중 배지·상태 필터, 결과보고서 PPT |
| 이승석 | 통합·예외 처리 / PPT 제작자 | WebConfig·CORS, GlobalExceptionHandler, 풀스택 디버깅 | 공통·필드 오류 개선, 이미지 업로드·드래그앤드롭·다운로드·생성 오류 안내 |

기본 담당은 역할분담 시트, 추가 업무는 추가목표 시트·코드 기준입니다. 위 추가 개발과 테스트 보강은 현재 main에 반영되었습니다.

## 6. 트러블슈팅

| 문제 | 원인 | 해결·현재 상태 |
| --- | --- | --- |
| Spring 전환 후 필드·로그인 불일치 | 대문자 JSON과 Java 필드, id/userId 명칭 차이 | @JsonProperty 유지, User.id 참조 통일, POST /login 연동 |
| 교차 출처 요청 실패 | Vite 5173과 API 8080의 Origin 차이 | CORS 전체 Origin·필요 메서드·헤더 허용, 쿠키 대신 Bearer 토큰 |
| 화면 버튼 제어만으로 권한 보호 불가 | 브라우저 사용자 ID·화면 상태를 신뢰할 수 없음 | JWT 서명·만료 검사 + DB 작성자 검사, 등록 작성자는 토큰 ID로 지정 |
| 관리자 판별이 특정 ID에 의존 | 아이디 문자열과 권한 결합 | User.role DB 저장·JWT 반영, 기존 role 누락 계정 초기 보완 |
| 재시작 후 데이터 유실·예제 중복 | 메모리 DB·재생성·무조건 초기화 | 파일 DB + ddl-auto:update, 빈 테이블만 초기화 |
| 테스트 DB 잠금 충돌 | 실행 서버·테스트가 같은 파일 DB 사용 | 도서 권한 통합 테스트를 별도 H2 메모리 DB로 분리 |
| 작성 내용·생성 표지 유실 | 저장 전 화면 메모리에만 존재 | DRAFT 임시저장·이어쓰기, beforeunload 안내, 완료 시 필수값 검증 |
| 연결 끊김 시 도서·표지 조회 불가 | 네트워크 요청에만 의존 | IndexedDB 캐시 조회·상태 안내, 로그아웃 시 캐시 삭제 |
| 정보나루 JSON 조회가 406 | Accept 헤더와 외부 응답 협상 문제 | format=json 쿼리 + Accept: */* 사용 |
| 잘못된 날짜가 500 | 파싱 예외를 범용 오류로 처리 | InvalidFieldException으로 전환해 400 반환 |
| 필드 오류를 화면에 연결하기 어려움 | details 키·오류 코드 불일치 | 소문자 필드명 통일, 장르 오류를 VALIDATION_ERROR·details.genre로 반환 |
| AI 실패 원인 구분 어려움 | 모든 실패에 같은 안내 | 인증·권한·요청 제한·크레딧·정책·외부 서버 오류 구분 |
| 협업용 API 키 경로가 개인 PC에 종속 | 바탕화면 파일 참조 | 프로젝트 config 파일·빈 예제 공유, 실제 키 Git 제외 |
| APP_CRYPTO_KEY 누락 시 서버 기동 실패 | 사용자 키 암호화 키에 기본값이 없음 | 최초 한 번 .env에 32바이트 Base64 키 생성, 매 실행 시 환경변수로 로드 |
| 회원가입 폼이 카드 밖으로 넘침 | Flex·Grid 항목의 기본 최소 너비 | 폼 min-width:0, 장르 minmax(0,1fr) 및 select 너비 제한; 320~1440px 검증 |
| 회원가입 병합 후 로그인 단위 테스트 5개 실패 | 테스트 Mock이 이전 평문 조회 방식에 의존 | findById와 실제 PasswordHasher 기준으로 수정 후 전체 테스트 통과 |

### 남은 개선 사항

- 오프라인 조회는 한 번 조회한 데이터가 대상입니다. 서비스 워커가 없어 완전 오프라인 상태에서 새 접속·새로고침까지 지원하지 않습니다.
- base64 표지를 목록에 담아 응답이 커집니다. 팀의 Postman 측정 보고에서는 6권 중 표지 0권일 때 약 2.6KB, 6권일 때 약 21.3MB였습니다. 당시 데이터·로컬 환경의 측정값입니다.
- WebP 품질 70 실험에서 약 92% 감소가 보고됐으나 main의 생성 출력은 PNG입니다. 압축·썸네일·파일 저장소 분리는 후속 검토 대상입니다.
- 기존 파일 DB에 새 STATUS 컬럼을 추가하면 이전 도서는 null일 수 있습니다. PUBLISHED 보정 마이그레이션은 추가 확인이 필요합니다.
- 실제 메일 발송에는 담당자가 자신의 SMTP 환경변수를 설정해야 합니다. 서버 암호화 키를 잃으면 저장된 사용자 키를 다시 등록해야 합니다.
- 운영 전 CORS 허용 Origin 제한, JWT 서명 키 관리, 비밀번호 변경 후 기존 토큰 무효화 정책과 예외 응답의 내부 정보 노출 범위를 추가 점검할 수 있습니다.

## 7. 주요 구현 결과

### 7.1 main 반영 기능

| 구분 | 구현 결과 |
| --- | --- |
| API 이관 | 기존 데이터 구조 유지, Spring Boot CRUD·장르·로그인 연동 |
| 도서 관리 | 제목·저자 검색, 장르·등록일·작성자·상태 필터, 정렬, 상세·수정·삭제 |
| 인증·인가 | POST 로그인·JWT, DB role, 작성자 수정·작성자/관리자 삭제 |
| 회원 기능 | 회원가입·ID 중복 확인·마이페이지·이메일 코드 기반 비밀번호 재설정 |
| 사용자 API 키 | AES-GCM 암호화 저장·마스킹·자동 입력·등록/변경/삭제·직접 입력 대체 |
| 임시저장 | 제목만 DRAFT 저장, 작성중 표시·우선 정렬, 상태 필터·이어쓰기·완료 전환 |
| AI 표지 | 정보·키워드 기반 생성·수정, 파일 업로드·드래그앤드롭·비교·적용·PNG 다운로드 |
| 키워드 탐색 | YES24 자동 슬라이드, 정보나루 월별 순위·가중치, 검색·정렬·최대 5개 선택 |
| 생성 흐름 | 선택 키워드 → 프롬프트 확인·수정 → 생성 창 → 생성 표지로 도서 등록 |
| 오프라인 | 도서·표지 IndexedDB 캐시, 실패 시 조회·안내, 로그아웃 캐시 초기화 |
| UI·오류 | MessageDialog, 권한별 버튼, 필드 오류·OpenAI 오류 안내 |

키워드 탐색은 페이지 커스텀 훅의 객체 상태와 하위 컴포넌트로 구성하며 Context·reducer는 사용하지 않습니다.

### 7.2 검증 결과

2026-12-09 최신 main·PR 통합 검증 결과입니다.

- Backend: `clean test bootJar` 성공, **167개 테스트 실패 0·오류 0**, JaCoCo 보고서 생성.
- 테스트 범위: 도서 CRUD·인가·임시저장, 회원가입·마이페이지, 비밀번호 해시·평문 계정 전환, API 키 암복호화·위변조 거부, JWT·필터, 메일 Mock, 인사이트 오류·정렬·캐시.
- Frontend: `npm run build`, `npm run lint` 실행 완료. 청크 크기와 일부 React effect·Fast Refresh 경고는 남아 있습니다.
- 실제 화면·API: 회원가입→로그인→마이페이지→저장 키 자동 입력, 임시저장→완료 전환, 이미지 업로드·드래그앤드롭·형식/5MB 검증·저장 후 조회·PNG 다운로드 확인.
- 잘못된 장르·경로 ID 400, 없는 주소 404, 인증 없음 401·권한 없음 403 확인.
- 회원가입·로그인·비밀번호 찾기의 320·375·560·1000·1440px 레이아웃 검증.
- 실제 유료 OpenAI 생성과 SMTP 발송을 자동 테스트에서 실행하지 않았습니다. 해당 외부 서비스의 계정·권한·네트워크에 따라 결과가 달라질 수 있습니다.

선택 키워드 관련 도서 API는 유지하고 화면 영역은 주석 처리했습니다. 실제 독자 CTR 수집·A/B 테스트는 구현 범위에 포함하지 않습니다.

### DB 구조

`users`, `books`, `genres`, `user_genres` 총 4개 테이블입니다. `user_genres.user_id → users.id`는 실제 외래키이고, 도서 작성자·도서 장르·관심 장르와 genres의 연결은 현재 서비스에서 검증하는 논리 관계입니다. `user_genres`에 복합 PK가 선언된 것은 아니며 관심 장르 3개 규칙은 서비스가 검사합니다.

새 DB에서는 DRAFT를 위해 소개·장르를 비워 둘 수 있습니다. 기존 파일 DB에는 이전 NOT NULL 제약이 남아 있을 수 있어 별도 마이그레이션 확인이 필요합니다. 제출 ZIP에는 개인 DB를 제외하여 신규 초기화 기준으로 실행합니다.

### 7.3 프로젝트 구조

```text
Frontend: miniproject_4/
├─ src/api/                   공통 요청·인사이트·IndexedDB 캐시
├─ src/components/            폼·알림·표지 생성·베스트셀러 슬라이드
│  └─ keyword-discovery/      순위·필터·프롬프트·표지 등록
├─ src/hooks/                 원격 데이터·키워드 화면 모델
├─ src/pages/                 로그인·회원가입·비밀번호 찾기·마이페이지·도서·키워드 탐색
├─ src/constants/             도서 상태
├─ src/styles/                공통·컴포넌트 스타일
├─ src/utils/                 권한·프롬프트 구성
├─ .env.example               API 주소 예제
└─ package.json

Backend: miniproject_5_backend/
├─ src/main/java/com/aivle/bookapp/
│  ├─ config/                 CORS·JWT·로그인 필터
│  ├─ controller/             도서·회원·장르·인사이트 API
│  ├─ service/                비즈니스 로직·외부 API·캐시
│  ├─ repository/             JPA·JPQL 조회
│  ├─ domain/                 Book·BookStatus·User·Genre
│  ├─ dto/                    로그인·인사이트 응답
│  └─ exception/              공통 예외·오류 응답
├─ src/main/resources/application.yaml
├─ src/test/                  단위·통합 테스트
├─ config/api-keys.properties.example
├─ data/                      로컬 H2 데이터, Git 제외
└─ build.gradle
```

### 제출 파일 구성

- `AI_02반_05조.zip`: `Frontend/`, `Backend/`, 최상위 `README.md`를 포함하는 통합 소스 ZIP
- `Frontend.zip`, `Backend.zip`: 각각 분리한 소스 ZIP
- 제외: node_modules, build, dist, .gradle, .git, IDE 개인 설정, 실제 .env·API 키 파일, data의 로컬 DB, 실행 로그·개인 실행 배치 파일
- 포함: package-lock.json, Gradle Wrapper, 설정 예제, 테스트 소스. 압축 해제 후 npm·Gradle로 필요한 의존성을 내려받습니다.
- PPT는 이 소스 패키지에 포함하지 않았습니다.

### 참고 자료

- [팀 역할·목표·추가목표 시트](https://docs.google.com/spreadsheets/d/19fJ9yfxxBtISiTtdXDaiT2fPhJ4jjt8FaREUkkVNQXg/edit?gid=2116560269#gid=2116560269)
- [팀 API 엔드포인트 정의](https://docs.google.com/spreadsheets/d/19fJ9yfxxBtISiTtdXDaiT2fPhJ4jjt8FaREUkkVNQXg/edit?gid=219195022#gid=219195022)
- [Frontend 저장소](https://github.com/gusdnr205/miniproject_4) · [Backend 저장소](https://github.com/gusdnr205/miniproject_5_backend)
