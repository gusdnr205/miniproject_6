# miniproject_6

기존 도서 표지 생성 프로젝트의 백엔드와 프론트엔드를 하나의 저장소로 구성했습니다.

```text
miniproject_6/
├── backend/   # Spring Boot · Java 17 · JPA · H2 · JWT
└── frontend/  # React · Vite · Swiper
```

기능, API 명세, 역할 및 트러블슈팅은 [백엔드 README](backend/README.md)와 [프론트엔드 README](frontend/README.md)를 참고하세요. 기존 문서의 저장소 이름은 이전 프로젝트를 가리키며, 이 저장소에서의 실행 위치는 아래와 같습니다.

## 백엔드 실행

Java 17 이상이 필요합니다. 저장소 루트에서 PowerShell로 실행합니다.

```powershell
cd backend
Copy-Item config/api-keys.properties.example config/api-keys.properties
# 최초 한 번만 생성합니다. 기존 .env가 있다면 덮어쓰지 않습니다.
if (!(Test-Path .env)) {
    $keyBytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($keyBytes)
    $rng.Dispose()
    $cryptoKey = [Convert]::ToBase64String($keyBytes)
    Set-Content -Path .env -Value "APP_CRYPTO_KEY=$cryptoKey" -Encoding ascii
}
.\gradlew.bat bootRun
```

서버 주소는 `http://localhost:8080`입니다. YES24·정보나루 키는 `backend/config/api-keys.properties`에 입력합니다. SMTP를 사용하는 비밀번호 재설정은 `MAIL_USERNAME`, `MAIL_PASSWORD` 설정이 추가로 필요합니다.

`backend/.env`와 `backend/config/api-keys.properties`는 백엔드가 자동으로 읽습니다. H2 DB는 `backend/data/`에 생성됩니다. IntelliJ에서는 `backend`를 Gradle 프로젝트로 열고 실행 설정의 Working directory를 `backend`로 지정하세요. 암호화 키는 DB와 함께 보관하고 재생성하지 마세요.

## 프론트엔드 실행

Node.js 22.12 이상을 권장합니다. 새 터미널에서 저장소 루트를 기준으로 실행합니다.

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

브라우저에서 터미널에 표시된 주소(기본 `http://localhost:5173`)를 엽니다. 프론트는 API를 상대 경로 `/api`로 요청하고(`frontend/.env`의 `VITE_API_URL=/api`, 없으면 기본값), Vite 개발 서버가 `/api`를 떼어 `http://localhost:8080`으로 프록시합니다. 배포 환경에서는 nginx가 같은 규칙으로 넘깁니다. 프론트엔드와 백엔드 사이에 소스 파일의 상대 경로 참조는 없습니다.

## 검증

각 폴더를 실행 위치로 사용합니다.

```powershell
# backend에서
.\gradlew.bat test
# frontend에서
npm run lint
npm run build
```

실제 키, 사용자 DB, Git 이력, 의존성 폴더와 빌드 결과물은 복사하지 않았습니다. 팀원마다 로컬 설정 파일을 준비하세요.

## 배포

`dev` 브랜치에 push하면 CodePipeline이 Source → Build → Approval(수동 승인) → Deploy(CodeDeploy) 순서로 자동 실행됩니다. 배포 대상은 Auto Scaling 그룹 `team6-bookapp-asg`이며, 한 대씩(OneAtATime) 배포하고 ALB `team6-alb`로 서비스합니다.

- 2026-12-21: dev push 후 파이프라인 자동 실행 확인
