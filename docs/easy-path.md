# 비개발자판 시제품: 준비 점검

> `easy-path` 브랜치의 시제품입니다. 태그 ch01~ch10에는 들어 있지 않습니다.

설치와 설정이 맞는지 하나씩 확인해 주는 도구 두 가지입니다. 막히면 먼저 이것부터 돌려 보세요.

| 도구 | 어디서 | 무엇을 보나 |
|------|--------|-------------|
| `npm run doctor` | 내 컴퓨터 터미널 | Node 버전, 패키지 설치, `.env.local`, 필요한 값 이름별 있음/없음, Supabase 연결, 마이그레이션(표·열·vector 확장), GitHub 원격, 매일 실행 파일. `--online`을 붙이면 Gemini 키도 한 번 물어봄 |
| `/setup` 화면 | 배포한 블로그 | 화면에 필요한 값 두 개의 있음/없음, Supabase 연결, 마이그레이션 |

두 도구 모두 **값은 보여 주지 않습니다.** 이름과 있음/없음만 보여 줍니다(값의 길이도 보여 주지 않음).

## npm run doctor

```bash
npm run doctor               # 기본 점검
npm run doctor -- --step 1   # 1단계까지 필요한 것만 점검(1~10)
npm run doctor -- --online   # Gemini 키도 실제로 한 번 확인(연습 모드 MOCK_AI=1 이면 건너뜀)
```

- `--step` 없이 처음 돌리면 아직 할 차례가 아닌 것까지 ❌로 나옵니다. 1단계에서는 7개(`.env.local`, Supabase 값 셋, Gemini 키, Supabase 연결, GitHub 원격)가 정상입니다. `--step 1`을 붙이면 지금 단계에 필요한 것만 봅니다.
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
✅ books 표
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
✅ books 표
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
| `GEMINI.md` | Antigravity 에이전트가 늘 읽는 규칙(단계, 금지 사항) |
| `.agents/mcp_config.example.json`, `.agents/mcp_config.readonly.example.json` | Supabase 커넥터 설정 예시(준비용, 읽기 전용). 실제 파일 `.agents/mcp_config.json`은 `.gitignore` |
| `test/agent-files.test.mjs` | 설정 예시에 토큰 칸이 없는지, 읽기 전용 구분, `.gitignore`, `GEMINI.md` 규칙 확인 |

## 에이전트와 함께 만들기 (Google Antigravity)

코드를 직접 쓰지 않고 Antigravity의 에이전트에게 말로 맡겨 만드는 길입니다. 에이전트는 저장소 맨 위의 `GEMINI.md`를 늘 읽고 그 규칙대로 일합니다.

> 근거: 아래 공식 문서를 2026-12-07에 읽고 정리했습니다. 서비스 화면과 조건은 바뀔 수 있으니 시작할 때 다시 확인하세요.
> antigravity.google/docs/rules/, /docs/mcp/, /docs/permissions/, /docs/plans/, antigravity.google/pricing, antigravity.google/terms/,
> supabase.com/docs/guides/getting-started/mcp, vercel.com/docs/agent-resources/vercel-mcp,
> github.com/github/github-mcp-server(docs/installation-guides/install-antigravity.md)

### 시작하기 전에

- **개인 Google 계정**으로 로그인합니다. 회사·학교(Workspace) 계정은 쓰지 않고, 회사 자료는 넣지 않습니다. Antigravity는 만 18세 이상만 쓸 수 있습니다.
- **데이터 사용:** 약관에 따르면 대화와 사용 기록은 저장되어 Google의 제품과 기계 학습 기술을 평가·개발·개선하는 데 쓰이고, Google 직원과 계약자가 볼 수 있습니다. 왼쪽 아래 사용자 이름 → Account → General의 "Enable telemetry"는 끕니다. 2026-12-10에 화면을 열어 봤을 때 대화 내용의 사용을 끄는 항목은 따로 찾지 못했습니다. 대화 내용은 개선에 쓰일 수 있다고 보고 키·비밀번호·개인 정보를 넣지 않습니다.
- **무료 한도:** 화면에는 "Antigravity Starter Quota"로 나옵니다(2026-12-10). 무료 개인 요금제는 한 주 단위로 채워지는 한도가 있습니다. 한도의 숫자는 공개되어 있지 않고, 한도는 바뀔 수 있다고 적혀 있습니다. 다 쓰면 다음 주까지 기다리거나 유료로 올려야 하니 실습을 한 주에 몰아서 하지 마세요.
- **권한 프리셋은 "Request Review"**(처음 값)로 둡니다. Settings → General → Global Permissions에 있습니다. Turbo(모든 명령을 묻지 않고 실행)와 원격 에이전트는 쓰지 않습니다. 같은 화면의 Tool permissions → Open에서 Deny 규칙에 `command(rm -rf)`, `command(sudo)`를 넣어 두면 더 안전합니다.
- **알림:** 처음 열 때 Notification Preferences 안내가 뜨면 켜 둡니다. 승인을 기다린다는 알림이 여기로 옵니다.
- **승인 창**이 뜨면 명령의 첫 단어와 무엇을 하려는지 한 줄 읽고 누릅니다. 지우기(`rm`, `DROP`, `delete`)와 처음 보는 주소로 무언가를 보내는 동작은 거절합니다.

### 안내 파일: GEMINI.md

Antigravity는 저장소 맨 위의 `AGENTS.md`나 `GEMINI.md`를 머리말 없이 늘 읽습니다. 이 저장소는 `GEMINI.md`를 씁니다. `AGENTS.md`는 Next.js 16.5의 `next dev`가 저절로 만들고 고치는 파일이라 `.gitignore`에 넣어 두었기 때문입니다. `.agents/rules/` 폴더는 머리말을 빠뜨리면 조용히 무시되어 쓰지 않습니다.

### 커넥터(MCP)

| 서비스 | 쓰는가 | 방법 |
|--------|--------|------|
| Supabase | 씁니다 | 한 프로젝트로 묶고(`project_ref`) 브라우저 로그인(OAuth). **준비 때만 쓰기 허용**, 테이블을 다 만들면 읽기 전용 |
| GitHub | 쓰지 않습니다 | 저장소 만들기·Secrets는 웹 화면, 코드 올리기는 에이전트가 터미널에서 `git`으로(승인 창 확인). 원격 커넥터는 토큰을 설정 파일에 그대로 적어야 하고, Secrets를 다루는 도구가 없어 얻는 것이 적습니다 |
| Vercel | 연결되면 읽기 도구만 | 아래 예시. Antigravity는 Vercel 문서의 지원 목록에 없어 연결이 되는지 확인하지 못했습니다. 안 되면 웹 화면만 씁니다 |

**Supabase 설정 순서**

1. 예시 파일을 복사합니다: `.agents/mcp_config.example.json` → `.agents/mcp_config.json`(이 파일은 `.gitignore`에 있어 올라가지 않습니다).
2. `YOUR_PROJECT_REF`를 내 프로젝트 ID로 바꿉니다. 프로젝트 주소 `https://<프로젝트 ID>.supabase.co`의 앞부분입니다. 키나 토큰을 넣는 칸은 없습니다.
3. Antigravity를 다시 열면 브라우저 로그인 창이 뜹니다. 로그인해 연결합니다.
4. 테이블을 만드는 동안 에이전트가 도구를 쓸 때마다 승인 창이 뜹니다. 무엇을 하는지 읽고 누릅니다.
5. `npm run doctor`에서 표와 열이 모두 ✅이면, `.agents/mcp_config.readonly.example.json`의 내용으로 `.agents/mcp_config.json`을 바꿔 읽기 전용(`read_only=true`)으로 돌립니다. 이때 예시의 `YOUR_PROJECT_REF`도 2단계처럼 내 프로젝트 ID로 다시 바꿉니다.

설정 파일을 화면에서 열려면: 문서에는 앱의 사이드바 Customizations → Installed → MCP Servers라고 적혀 있지만, 2026-12-10에 연 앱의 왼쪽 메뉴는 New Conversation · Automations · Plugins · Settings였고 그 이름이 없었습니다. Plugins와 Settings 안을 찾아보고, 없으면 위의 파일을 직접 고칩니다. IDE는 에이전트 창 위의 ··· → MCP Servers → Manage MCP Servers → View raw config.

Supabase 문서의 주의(원문 요약): 커넥터는 내 개발자 권한으로 움직이고, 위험한 SQL을 묻는 확인은 모든 경우를 잡지 못하며, 데이터 속 지시문을 막는 장치도 완전하지 않습니다. 도구 실행마다 사람이 승인하는 설정을 켜 둡니다. 커넥터에는 서비스 롤 키를 돌려주는 도구가 없습니다.

**Vercel 예시(연결 확인 전이라 파일로 두지 않음)**

```json
{
  "mcpServers": {
    "vercel": {
      "serverUrl": "https://mcp.vercel.com",
      "enabledTools": [
        "list_projects",
        "get_project",
        "list_deployments",
        "get_deployment",
        "get_deployment_build_logs",
        "get_runtime_logs",
        "get_runtime_errors"
      ]
    }
  }
}
```

`enabledTools`에 적은 읽기 도구만 에이전트에게 보입니다. `get_project_env`와 `filter_project_envs`는 넣지 않습니다. 환경 변수의 실제 값(복호화한 값)을 돌려주어 키가 대화에 올라올 수 있기 때문입니다. 연결하면 내 Vercel 계정과 같은 권한을 주게 되므로, 로그인 동의 화면에서 주소가 `mcp.vercel.com`인지 확인합니다.

### 단계별 안내

저장소 폴더를 연 뒤 New Conversation에 아래 문장을 그대로 넣으면 됩니다. 사람이 앱에서 끝까지 해 본 것은 1·2단계입니다(2026-12-10). 3단계부터는 스크립트와 화면만 확인했고, 앱에서 말로 맡겨 본 기록은 없습니다.

웹 화면 메뉴 이름은 2026-12-07 기준으로 적었고, Antigravity 외 서비스의 메뉴는 이번에 화면으로 다시 확인하지 않았습니다. 이름이 다르면 비슷한 메뉴를 찾으세요.

#### 1. 준비

- 에이전트에게 이렇게 말하세요
  - 「이 저장소를 내 컴퓨터에서 돌릴 준비가 됐는지 확인해 줘. 필요한 걸 설치하고 npm run doctor -- --step 1 결과를 보여 줘.」
- 웹 화면에서 할 일: nodejs.org에서 LTS 버전 설치(22.18 이상).
- 확인: `npm run doctor -- --step 1`에서 Node와 패키지 설치가 ✅.

#### 2. 로컬 실행

- 에이전트에게 이렇게 말하세요
  - 「블로그를 내 컴퓨터에서 띄워 줘. 열 주소를 알려 주고, 샘플 글이 보이는지 같이 확인하자.」
- 웹 화면에서 할 일: 없음. 에이전트가 앱 오른쪽에 브라우저를 열어 http://localhost:3000 을 보여 줍니다. 그 창의 빨간 Stop은 에이전트의 브라우저 조작을 멈추는 단추입니다.
- 확인: 첫 화면과 `/blog`에 샘플 글 2편.

#### 3. Supabase

- 에이전트에게 이렇게 말하세요
  - 「Supabase 커넥터가 연결됐어. supabase/migrations 의 파일을 번호 순서대로 적용하고 싶어. 각 파일이 무엇을 만드는지 먼저 설명하고, 하나씩 내 승인을 받고 실행해 줘.」
  - 「표를 다 만들었으면 커넥터를 읽기 전용으로 바꾸는 방법을 알려 줘.」
- 웹 화면에서 할 일
  - supabase.com에서 새 프로젝트 만들기(무료 요금제).
  - Project Settings → API(또는 API Keys)에서 Project URL, anon(publishable) 키, service_role(secret) 키를 확인하고, `.env.example`을 복사한 `.env.local`에 **직접** 붙여 넣기. 대화창에는 붙이지 않습니다.
  - 커넥터를 쓰지 않는다면: 왼쪽 메뉴 SQL Editor에서 `supabase/migrations/` 파일 내용을 번호 순서대로 붙여 넣고 Run.
- 확인: `npm run doctor -- --step 3`에서 Supabase 연결, 표·열, vector 확장이 모두 ✅.

#### 4. 첫 글(연습 모드)

- 에이전트에게 이렇게 말하세요
  - 「키 없이 연습 모드로 소식을 모으고 글을 한 편 써 줘. 초안으로 저장해서 내가 먼저 읽을 수 있게 해 줘.」(에이전트는 `MOCK_AI=1`, `PUBLISH_MODE=draft`로 실행합니다)
  - 「초안 목록을 보여 주고, 내가 고른 글을 공개해 줘.」(`npm run publish`)
- 웹 화면에서 할 일: 없음.
- 확인: `npm run doctor -- --step 4` 모두 ✅, 공개한 뒤 `/blog`에 글이 보임.

#### 5. 실제 키

- 에이전트에게 이렇게 말하세요
  - 「Gemini 키를 .env.local 에 넣었어. 값은 보여 주지 말고, 키가 맞는지만 확인해 줘.」(`npm run doctor -- --online`)
- 웹 화면에서 할 일: Google AI Studio(aistudio.google.com)의 API 키 화면에서 키를 만들고 `.env.local`의 `GEMINI_API_KEY=` 뒤에 직접 붙여 넣기.
- 확인: `npm run doctor -- --online`에서 Gemini API 키 ✅.

#### 6. GitHub에 올리기

- 에이전트에게 이렇게 말하세요
  - 「GitHub에 빈 공개 저장소를 만들었어. 주소는 https://github.com/내-이름/solo-blog-starter 야. 올리기 전에 git status 를 보여 주고 .env.local 이 없는지 확인한 다음 올려 줘.」
- 웹 화면에서 할 일: github.com 오른쪽 위 + → New repository에서 빈 공개 저장소 만들기(README 추가 없이). 처음 `git push`할 때 브라우저 로그인 창이 뜨면 로그인.
- 확인: `npm run doctor -- --step 6`에서 GitHub 원격 ✅.

#### 7. Vercel

- 에이전트에게 이렇게 말하세요
  - 「Vercel에 배포했어. Vercel 환경 변수에는 무엇을 넣고 무엇을 넣지 말아야 하는지 다시 알려 줘.」
  - 「배포가 실패했어. 빌드 로그를 읽고 원인을 설명해 줘. 고칠 때는 먼저 무엇을 바꿀지 말해 줘.」(Vercel 커넥터가 연결됐을 때)
- 웹 화면에서 할 일
  - vercel.com에서 Add New → Project → GitHub 저장소 가져오기.
  - Settings → Environment Variables에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 두 개만 입력. 서비스 롤 키와 Gemini 키는 넣지 않습니다.
  - 설정을 점검하고 싶으면 `SETUP_PAGE` = `1`을 잠시 넣고 다시 배포한 뒤 `/setup`을 엽니다. 다 보면 지웁니다.
- 확인: 배포한 주소의 `/blog`가 열림, `/setup`이 모두 ✅.

#### 8. 매일 실행

- 에이전트에게 이렇게 말하세요
  - 「매일 자동으로 글을 쓰게 하고 싶어. GitHub에서 어떤 Secrets와 Variables를 어디에 넣어야 하는지 이름만 알려 줘. 처음에는 초안으로 쌓이게 해 줘.」
  - 「Actions 실행이 실패했어. 로그를 붙일게(키가 섞여 있지 않은지 먼저 봤어). 원인을 설명해 줘.」
- 웹 화면에서 할 일
  - 저장소 Settings → Secrets and variables → Actions에서 Secrets(`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`)와 Variables(`PUBLISH_MODE` = `draft`) 입력.
  - Actions 탭 → daily → Run workflow로 한 번 돌려 보기.
- 확인: 실행 화면 요약에 "### 작성"이 보임, `npm run publish`로 초안 목록이 보임.

#### 9. 트렌드

- 에이전트에게 이렇게 말하세요
  - 「이번 주 모은 소식을 주제별로 묶어서 기록해 줘. 연습 모드로 먼저 해 보고 결과를 설명해 줘.」
- 웹 화면에서 할 일: 없음. 블로그의 `/trends`에서 주를 골라 봅니다.
- 확인: `npm run doctor`에서 vector 확장과 trend_topics 표 ✅, `/trends`에 주제가 보임.

#### 10. 책(선택)

이 단계의 글쓰기에는 Claude Code가 필요하고, Claude Code는 유료 계정이 있어야 합니다(code.claude.com/docs/en/setup, 2026-12-23 확인). 없으면 9단계에서 멈춰도 블로그는 그대로 돕니다.

- 에이전트에게 이렇게 말하세요
  - 「지난달 트렌드 기록으로 책 쓸 준비를 해 줘. 요청을 등록하고 시작한 다음, 만들어진 brief.md 를 내가 고칠 수 있게 열어 줘.」(`npm run book -- request`, `npm run book -- start <달>`)
  - 「책이 다 됐어. 원고 폴더를 점검해 줘. 공개는 내가 읽고 나서 말할게.」(`npm run book -- check <달> <폴더>`)
- 웹 화면에서 할 일: 없음. 글쓰기는 `start`가 마지막에 보여 준 문장을 Claude Code에 붙여 넣어 맡깁니다.
- 확인: `npm run book -- list`에서 그 달이 검토 대기로 보임. 공개한 뒤 `/books`에 책이 보임.

### 막혔을 때

- 에이전트에게 이렇게 말하세요
  - 「npm run doctor 를 실행하고, ❌가 있으면 위에서부터 하나씩 같이 고치자.」
