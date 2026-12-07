# 비개발자판 시제품: 준비 점검

> `easy-path` 브랜치의 시제품입니다. 태그 ch01~ch09에는 들어 있지 않습니다.

설치와 설정이 맞는지 하나씩 확인해 주는 도구 두 가지입니다. 막히면 먼저 이것부터 돌려 보세요.

| 도구 | 어디서 | 무엇을 보나 |
|------|--------|-------------|
| `npm run doctor` | 내 컴퓨터 터미널 | Node 버전, 패키지 설치, `.env.local`, 필요한 값 이름별 있음/없음, Supabase 연결, 마이그레이션(표·열·vector 확장), GitHub 원격, 매일 실행 파일. `--online`을 붙이면 Gemini 키도 한 번 물어봄 |
| `/setup` 화면 | 배포한 블로그 | 화면에 필요한 값 두 개의 있음/없음, Supabase 연결, 마이그레이션 |

두 도구 모두 **값은 보여 주지 않습니다.** 이름과 있음/없음만 보여 줍니다(값의 길이도 보여 주지 않음).

## npm run doctor

```bash
npm run doctor               # 기본 점검
npm run doctor -- --online   # Gemini 키도 실제로 한 번 확인(연습 모드 MOCK_AI=1 이면 건너뜀)
```

- 걸린 항목마다 `→` 다음 줄에 고칠 방법이 나옵니다.
- 마지막 줄 "다음에 할 일"은 처음 걸린 항목의 고칠 방법입니다. 위에서부터 하나씩 고치고 다시 돌리면 됩니다.
- 걸린 것이 하나라도 있으면 종료 코드가 1입니다.
- Gemini 키 확인은 모델 목록을 한 번 조회하는 가벼운 요청입니다(글을 쓰지 않음).

### 모두 통과한 경우

로컬 Supabase, 연습 모드, 실제 실행(종료 코드 0). 저장소를 만든 컴퓨터에는 GitHub 원격이 없어서, 복제본에 자리표시자 원격(`https://github.com/your-name/solo-blog-starter.git`)을 붙여 돌렸습니다. 원격 주소는 출력에 나오지 않습니다.

```bash
MOCK_AI=1 npm run doctor
```

```text
> solo-blog-starter@0.1.0 doctor
> node scripts/doctor.mjs

준비 점검을 시작합니다.

✅ Node.js v26.13.0 (22.18 이상 필요)
✅ 필요한 패키지 설치(npm ci)
✅ .env.local 파일
✅ NEXT_PUBLIC_SUPABASE_URL: 있음
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY: 있음
✅ SUPABASE_SERVICE_ROLE_KEY: 있음
✅ GEMINI_API_KEY: 없음 (연습 모드라 괜찮습니다)
✅ Supabase 연결(anon 키로 공개 글 읽기)
✅ posts 표
✅ trends 표
✅ posts.style 열
✅ vector 확장과 trends.embedding 열
✅ trend_topics 표
✅ GitHub 원격 저장소 연결됨 (지금 브랜치 easy-path)
✅ .github/workflows/daily.yml (매일 자동 실행)

모두 통과했습니다.
다음에 할 일: 모두 준비됐습니다. MOCK_AI=1 npm run collect 로 연습을 시작하세요.
```

### 값 하나가 빠진 경우

`.env.local`에서 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 줄을 지우고 실행(실제 실행, 종료 코드 1). 그 값이 없으니 DB 점검은 건너뜁니다.

```text
> solo-blog-starter@0.1.0 doctor
> node scripts/doctor.mjs

준비 점검을 시작합니다.

✅ Node.js v26.13.0 (22.18 이상 필요)
✅ 필요한 패키지 설치(npm ci)
✅ .env.local 파일
✅ NEXT_PUBLIC_SUPABASE_URL: 있음
❌ NEXT_PUBLIC_SUPABASE_ANON_KEY: 없음
   → Supabase 프로젝트 설정의 API 화면(anon 또는 publishable 키)에서 값을 복사해 .env.local 의 NEXT_PUBLIC_SUPABASE_ANON_KEY= 뒤에 붙여 넣으세요.
✅ SUPABASE_SERVICE_ROLE_KEY: 있음
✅ GEMINI_API_KEY: 없음 (연습 모드라 괜찮습니다)
❌ Supabase 연결: 확인 못 함
   → 위에서 없다고 나온 Supabase 값을 먼저 .env.local 에 넣으세요.
✅ GitHub 원격 저장소 연결됨 (지금 브랜치 easy-path)
✅ .github/workflows/daily.yml (매일 자동 실행)

고칠 것이 2개 있습니다.
다음에 할 일: Supabase 프로젝트 설정의 API 화면(anon 또는 publishable 키)에서 값을 복사해 .env.local 의 NEXT_PUBLIC_SUPABASE_ANON_KEY= 뒤에 붙여 넣으세요.
```

### 마이그레이션 하나가 빠진 경우

로컬 DB에서 `trend_topics` 표를 지우고 실행(실제 실행, 종료 코드 1). 어느 파일을 실행하면 되는지 알려 줍니다.

```text
> solo-blog-starter@0.1.0 doctor
> node scripts/doctor.mjs

준비 점검을 시작합니다.

✅ Node.js v26.13.0 (22.18 이상 필요)
✅ 필요한 패키지 설치(npm ci)
✅ .env.local 파일
✅ NEXT_PUBLIC_SUPABASE_URL: 있음
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY: 있음
✅ SUPABASE_SERVICE_ROLE_KEY: 있음
✅ GEMINI_API_KEY: 없음 (연습 모드라 괜찮습니다)
✅ Supabase 연결(anon 키로 공개 글 읽기)
✅ posts 표
✅ trends 표
✅ posts.style 열
✅ vector 확장과 trends.embedding 열
❌ trend_topics 표: 없음
   → Supabase의 SQL Editor에서 supabase/migrations/004_trend_topics.sql 내용을 붙여 넣고 Run 을 누르세요.
✅ GitHub 원격 저장소 연결됨 (지금 브랜치 easy-path)
✅ .github/workflows/daily.yml (매일 자동 실행)

고칠 것이 1개 있습니다.
다음에 할 일: Supabase의 SQL Editor에서 supabase/migrations/004_trend_topics.sql 내용을 붙여 넣고 Run 을 누르세요.
```

## /setup 화면

배포한 블로그에서 설정이 맞는지 볼 때 씁니다. 운영 중에 아무나 보지 않도록 **환경 변수 `SETUP_PAGE=1`일 때만 열리고, 아니면 404**입니다.

1. Vercel 프로젝트 → Settings → Environment Variables에 `SETUP_PAGE` = `1`을 넣고 다시 배포합니다.
2. `https://내-블로그-주소/setup`을 엽니다.
3. 다 확인했으면 `SETUP_PAGE`를 지우고 다시 배포합니다.

화면에는 화면에 필요한 값 두 개(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)만 나옵니다. 서비스 롤 키와 Gemini 키는 Vercel에 넣지 않는 값이라 이 화면에서 보지 않고, `npm run doctor`로 확인합니다.

확인한 것(로컬, 실제 실행):

```text
SETUP_PAGE 없음: 404
SETUP_PAGE=1: 200
```

화면 HTML에서 키 값(JWT 형식)과 Supabase 주소를 찾아본 결과는 0건이었습니다.

## 코드 위치

| 파일 | 내용 |
|------|------|
| `scripts/lib/checks.mjs` | 판정 함수들(`checkNode`, `checkEnvNames`, `judgeProbe`, `judgeConnection`, `probeDatabase`, `judgeGemini`, `nextStep` 등). doctor와 /setup이 함께 씀 |
| `scripts/doctor.mjs` | 터미널 점검 |
| `src/app/setup/page.tsx` | /setup 화면 |
| `test/checks.test.mjs` | 판정 함수 테스트, doctor 출력에 값이 나오지 않는지 검사 |
