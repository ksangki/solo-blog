# 장별 변경 기록

책 본문을 쓸 때 보는 1차 자료입니다. 장마다 바꾼 파일, 본문이 인용할 코드 위치, 독자가 칠 명령과 실제로 실행해 얻은 출력을 적습니다.

- 줄 번호는 **그 장의 태그 기준**입니다. 뒤 장에서 파일이 바뀌면 줄 번호도 달라집니다.
- 출력은 저장소를 만들 때 실제로 실행해 얻은 것이고, 줄인 곳은 `...` 한 줄로 표시했습니다. 서버 포트는 저장소를 만들 때 다른 번호(3197~3199)를 썼지만 문서에는 기본값 3000으로 적었습니다. 오류 메시지 속 저장소 경로는 `/path/to/solo-blog-starter`로 바꿔 적었습니다.
- 연습 모드(`MOCK_AI=1`)나 로컬 DB에서 얻은 출력은 그렇다고 적었습니다. 시각·건수처럼 실행할 때마다 바뀌는 값은 독자 화면과 다를 수 있습니다.

## ch01: 뼈대

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `package.json` | next 16.5.0, react 19.2.9, typescript 5.9.3. `"type": "module"`, Node 22.18 이상 |
| `tsconfig.json`, `next.config.ts` | Next.js 기본 설정. `@/*` 별칭은 `src/*` |
| `.gitignore` | `node_modules`, `.next`, `.env.local` 등. `AGENTS.md`도 넣음: Next.js 16.5의 `next dev`가 AI 코딩 도구용 안내 파일을 저장소 맨 위에 저절로 만들기 때문 |
| `src/app/layout.tsx` | 머리말(사이트 이름, 블로그 링크)과 바닥글 |
| `src/app/page.tsx` | 첫 화면. 최근 글 3편 |
| `src/app/blog/page.tsx` | 글 목록 |
| `src/app/blog/[slug]/page.tsx` | 글 화면. 한국어 슬러그를 풀어서 찾음 |
| `src/lib/posts.ts` | `content/posts/*.md`를 읽는 함수 두 개 |
| `src/lib/markdown.ts` | 작은 마크다운 변환기. HTML을 먼저 이스케이프 |
| `src/lib/slug.ts` | `decodeSlug` |
| `content/posts/*.md` | 샘플 글 2편(한국어 슬러그 1, 영문 슬러그 1) |
| `test/markdown.test.mjs` | 변환기와 슬러그 테스트 5개 |

### 본문이 인용할 코드

- `src/app/blog/[slug]/page.tsx:10-12`: `params`는 Promise라 `await`로 꺼내고, `decodeSlug`로 풀어서 글을 찾고, 없으면 `notFound()`.
- `src/lib/slug.ts:4-10`: `decodeURIComponent`를 `try`로 감싼 이유(잘못된 `%` 표기).
- `src/lib/markdown.ts:5-11`: HTML 특수 문자를 먼저 바꾸는 `escapeHtml`. AI가 쓴 글을 그대로 HTML로 넣지 않는 이유.
- `src/lib/markdown.ts:26`: 링크는 `http`, `https` 주소만.
- `src/lib/posts.ts:30`: 파일 이름 대신 front matter의 `slug`를 쓰는 이유(macOS의 한글 파일 이름 NFD 저장).

### 확인한 사실: 한국어 슬러그는 인코딩된 채로 들어온다

Next.js 16.5.0에서 `decodeSlug`를 빼고, `params.slug`를 그대로 찾게 바꾼 뒤 `console.log("RAW_SLUG", slug, decodeSlug(slug))`를 넣어 보았습니다(실험 후 되돌림, 실제 실행).

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/blog/%EC%B2%AB-%EA%B8%80-%EB%B8%94%EB%A1%9C%EA%B7%B8%EB%A5%BC-%EC%8B%9C%EC%9E%91%ED%95%98%EB%A9%B0
```

```text
404
```

서버 쪽 로그(앞은 받은 값, 뒤는 푼 값):

```text
RAW_SLUG %EC%B2%AB-%EA%B8%80-%EB%B8%94%EB%A1%9C%EA%B7%B8%EB%A5%BC-%EC%8B%9C%EC%9E%91%ED%95%98%EB%A9%B0 첫-글-블로그를-시작하며
```

`params.slug`는 `%EC%B2%AB...` 그대로였고, 풀지 않으면 글을 찾지 못해 404가 났습니다. `decodeSlug`를 넣은 뒤에는 200입니다.

### 독자가 칠 명령과 출력

```bash
git checkout ch01
npm ci
npm test
```

```text

> solo-blog-starter@0.1.0 test
> node --test test/*.test.mjs

✔ 제목, 목록, 문단을 HTML로 바꾼다 (0.825875ms)
✔ 본문의 HTML 태그는 글자로 남는다 (0.122917ms)
✔ http(s) 링크만 a 태그가 된다 (0.105042ms)
✔ 코드 블록 안은 꾸밈을 바꾸지 않는다 (0.043625ms)
✔ 한국어 슬러그를 풀고, 잘못된 표기는 그대로 둔다 (0.050125ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 125.969834
```

```bash
npm run build
```

```text

> solo-blog-starter@0.1.0 build
> next build

▲ Next.js 16.5.0 (Turbopack)
✓ Running next.config.ts took 771ms

  Creating an optimized production build ...
✓ Compiled successfully in 810ms
  Running TypeScript ...
  Finished TypeScript in 1445ms ...
  Collecting page data using 6 workers ...
  Generating static pages using 6 workers (0/4) ...
  Generating static pages using 6 workers (1/4) 
  Generating static pages using 6 workers (2/4) 
  Generating static pages using 6 workers (3/4) 
✓ Generating static pages using 6 workers (4/4) in 100ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /blog
└ ƒ /blog/[slug]


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

`npm run start`로 띄운 뒤 주소마다 상태 코드를 확인했습니다(실제 실행, `npm run dev`도 같음).

```bash
for u in / /blog /blog/how-this-blog-works /blog/%EC%B2%AB-%EA%B8%80-%EB%B8%94%EB%A1%9C%EA%B7%B8%EB%A5%BC-%EC%8B%9C%EC%9E%91%ED%95%98%EB%A9%B0 /blog/nope; do echo "$u $(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000$u)"; done
```

```text
/ 200
/blog 200
/blog/how-this-blog-works 200
/blog/%EC%B2%AB-%EA%B8%80-%EB%B8%94%EB%A1%9C%EA%B7%B8%EB%A5%BC-%EC%8B%9C%EC%9E%91%ED%95%98%EB%A9%B0 200
/blog/nope 404
```

## ch02: 글 창고

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `supabase/migrations/001_posts.sql` | `posts` 표, RLS 켜기, anon은 `status = 'published'`만 읽는 정책 |
| `supabase/seed.sql` | 공개 글 1편(공개 시각 `now() - interval '3 days'`), 초안 1편. 날짜를 고정하지 않아 언제 따라 해도 4장의 "최근 7일 글"이 1편으로 잡힘 |
| `supabase/config.toml` | `npx supabase init`이 만든 로컬 Supabase 설정(손대지 않음) |
| `src/lib/supabase.ts` | anon 키로 만드는 화면용 클라이언트. 설정이 없으면 `null` |
| `src/lib/posts.ts` | DB에서 읽기. 설정이 없으면 1장 샘플 글 |
| `src/app/page.tsx`, `src/app/blog/page.tsx` | `export const dynamic = 'force-dynamic'` |
| `scripts/lib/env.mjs` | `.env.local`을 `process.loadEnvFile`로 읽기 |
| `scripts/lib/db.mjs` | 스크립트용 클라이언트(서비스 롤, anon) |
| `scripts/check-db.mjs` | anon과 서비스 롤로 각각 세어 RLS 확인 |
| `.env.example` | 변수 이름 3개(값 없음) |
| `test/migrations.test.mjs` | 모든 표에 RLS가 켜져 있는지, anon 쓰기 정책이 없는지 |

### 본문이 인용할 코드

- `supabase/migrations/001_posts.sql:19-26`: RLS를 켜고 anon에게 published만 허락하는 정책.
- `src/lib/supabase.ts:5-10`: 화면은 anon 키만 씀. 서비스 롤 키를 화면에 두지 않는 이유(주석 3-4행).
- `src/lib/posts.ts:39-40`: DB 설정이 없으면 샘플 글로 돌아감(DB를 만들기 전에도 화면이 열림).
- `src/lib/posts.ts:46`: RLS가 있어도 코드에서 한 번 더 `status`를 거는 이유.
- `scripts/lib/db.mjs:6-11`: 서비스 롤 클라이언트는 scripts에만.
- `src/app/blog/page.tsx:5`: `force-dynamic`. 빌드할 때 DB를 읽지 않고, 새 글이 바로 보임.

### 독자가 칠 명령과 출력

로컬 Supabase(Docker 필요)로 확인했습니다. 클라우드 프로젝트라면 `001_posts.sql`과 `seed.sql`을 SQL Editor에 차례로 붙여 실행합니다.

```bash
npx supabase start          # 처음에는 이미지를 받느라 몇 분 걸림
npx supabase status         # API URL, anon key, service_role key 확인 → .env.local
```

마이그레이션을 다시 적용하려면 `npx supabase db reset`. 그 출력 중 마이그레이션 부분(로컬 DB, 실제 실행):

```text
...
Seeding globals from roles.sql...
Applying migration 001_posts.sql...
Seeding data from supabase/seed.sql...
...
```

```bash
npm run check-db
```

```text

> solo-blog-starter@0.1.0 check-db
> node scripts/check-db.mjs

서비스 롤: 2편 (초안 포함)
anon     : 1편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

```bash
npm run build
```

```text

> solo-blog-starter@0.1.0 build
> next build

▲ Next.js 16.5.0 (Turbopack)
- Environments: .env.local
✓ Running next.config.ts took 815ms

  Creating an optimized production build ...
✓ Compiled successfully in 1247ms
  Running TypeScript ...
  Finished TypeScript in 2.5s ...
  Collecting page data using 6 workers ...
  Generating static pages using 6 workers (0/2) ...
✓ Generating static pages using 6 workers (2/2) in 53ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /blog
└ ƒ /blog/[slug]


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

빌드 출력에서 DB를 읽는 화면이 `ƒ (Dynamic)`으로 바뀝니다. `- Environments: .env.local` 줄은 `.env.local`이 있을 때만 나옵니다.

`npm run start`로 띄운 뒤 목록과 글 화면을 확인했습니다(로컬 DB, 실제 실행). 초안은 목록에 없고, 주소로 열어도 404입니다.

```bash
curl -s http://localhost:3000/blog | grep -o '<h2><a[^<]*</a>'
```

```text
<h2><a href="/blog/글-창고를-옮겼습니다">글 창고를 파일에서 데이터베이스로 옮겼습니다</a>
```

```bash
for u in /blog/%EA%B8%80-%EC%B0%BD%EA%B3%A0%EB%A5%BC-%EC%98%AE%EA%B2%BC%EC%8A%B5%EB%8B%88%EB%8B%A4 /blog/%EC%95%84%EC%A7%81-%EA%B3%B5%EA%B0%9C%ED%95%98%EC%A7%80-%EC%95%8A%EC%9D%80-%EC%B4%88%EC%95%88; do echo "$u $(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000$u)"; done
```

```text
/blog/%EA%B8%80-%EC%B0%BD%EA%B3%A0%EB%A5%BC-%EC%98%AE%EA%B2%BC%EC%8A%B5%EB%8B%88%EB%8B%A4 200
/blog/%EC%95%84%EC%A7%81-%EA%B3%B5%EA%B0%9C%ED%95%98%EC%A7%80-%EC%95%8A%EC%9D%80-%EC%B4%88%EC%95%88 404
```

### 참고: 로컬 Supabase를 가볍게 띄우기

저장소를 만들 때는 필요 없는 서비스를 빼고 띄웠습니다. 키를 `status`로 보려면 인증 서비스(gotrue)는 켜 두어야 했습니다(뺐더니 `status`에 키가 나오지 않음).

```bash
npx supabase start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```

## ch03: 수집

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `supabase/migrations/002_trends.sql` | `trends` 표. `url`은 unique, `has_excerpt` 표시. 정책 없음(anon 읽기 불가) |
| `config/feeds.json` | 기본 피드 2개(GeekNews, Velopers)와 각 연습용 파일 경로 |
| `scripts/lib/feeds.mjs` | 주소 다듬기, 발췌 판정, 중복 제거, 피드 읽기 |
| `scripts/collect.mjs` | 수집 스크립트. `--dry-run`, `MOCK_AI=1`(연습 모드) |
| `fixtures/rss/*.xml` | 연습용 가짜 피드 2개(지어낸 글 12건, example 도메인) |
| `test/feeds.test.mjs` | 주소 다듬기, 발췌 판정, 중복 제거, 연습 피드 건수 |
| `package.json` | rss-parser 3.13.0, `npm run collect` |

연습용 피드에는 일부러 넣은 것이 있습니다: 두 피드에 같은 글(한쪽 주소에 `utm_`과 `#comments`), 발췌가 짧은 글 2건, 사람 확인 페이지가 수집된 글 1건, `topic?id=101`처럼 쿼리가 글을 가리키는 주소.

### 본문이 인용할 코드

- `scripts/lib/feeds.mjs:12-26`: `normalizeUrl`. 해시와 `utm_`만 떼고 쿼리는 남기는 이유(주석 12-14행).
- `scripts/lib/feeds.mjs:6-10`: `MIN_EXCERPT = 80`과 확인 페이지 문구.
- `scripts/lib/feeds.mjs:61-73`: `dedupe`. 주소 또는 제목(공백·문장 부호 무시)이 같으면 먼저 온 것만.
- `scripts/lib/feeds.mjs:79-95`: 내려받기는 `fetch`(15초 제한), 읽기는 rss-parser.
- `scripts/lib/feeds.mjs:97-110`: 피드 하나가 실패해도 계속.
- `scripts/collect.mjs:20-30`: 이미 저장한 주소를 빼고 새 글만 남기기.
- `scripts/collect.mjs:46-47`: 모든 피드가 실패했을 때만 실패로 끝냄.

### 확인한 사실: rss-parser의 parseURL은 프로세스를 끝내지 않았다

처음에는 rss-parser의 `parseURL`로 내려받았습니다. 실제 피드로 `--dry-run`을 돌리자 결과는 2초 안에 다 찍혔는데 프로세스가 200초 넘게 끝나지 않았습니다(Node 26.13, 연습용 파일을 읽을 때는 바로 끝남). 내려받기를 `fetch` + `AbortSignal.timeout(15000)`로 바꾸고 rss-parser에는 `parseString`만 맡기자 2초에 끝났습니다. GitHub Actions에서 잡이 끝나지 않고 시간만 쓰는 일을 막으려는 변경입니다.

### 독자가 칠 명령과 출력

DB 없이, 인터넷 없이(연습 모드):

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 node scripts/collect.mjs --dry-run
```

```text
[수집] 연습 모드(fixtures) 중복 제거 후 11건, 새 글 11건 (발췌 있음 8, 발췌 없음 3)
  ○ [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
  ○ [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  ○ [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
  × [geeknews] 새 터미널 앱 공개
  ○ [geeknews] Show: 혼자 만든 RSS 읽기 도구
  ○ [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
  ○ [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
  ○ [velopers] GitHub Actions 예약 실행이 늦게 도는 이유
  ○ [velopers] Next.js 16에서 동적 라우트 params 다루기
  × [velopers] 지난주 밋업 후기
  × [velopers] 확인 페이지만 수집된 글
[수집] --dry-run: DB에 쓰지 않았습니다.
```

(연습 모드 출력. 12건 중 같은 글 1건이 합쳐져 11건. `SKIP_ENV_FILE=1`은 `.env.local`을 읽지 않게 하는 스위치로, DB 설정 없이 돌린 것과 같습니다.)

DB에 저장(로컬 DB, 연습 모드, 실제 실행). 두 번째 실행은 이미 저장한 주소를 빼서 0건입니다.

```bash
MOCK_AI=1 npm run collect
```

```text

> solo-blog-starter@0.1.0 collect
> node scripts/collect.mjs

[수집] 연습 모드(fixtures) 중복 제거 후 11건, 새 글 11건 (발췌 있음 8, 발췌 없음 3)
  ○ [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
  ○ [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  ○ [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
  × [geeknews] 새 터미널 앱 공개
  ○ [geeknews] Show: 혼자 만든 RSS 읽기 도구
  ○ [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
  ○ [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
  ○ [velopers] GitHub Actions 예약 실행이 늦게 도는 이유
  ○ [velopers] Next.js 16에서 동적 라우트 params 다루기
  × [velopers] 지난주 밋업 후기
  × [velopers] 확인 페이지만 수집된 글
[수집] 11건 저장했습니다.
```

```bash
MOCK_AI=1 npm run collect
```

```text

> solo-blog-starter@0.1.0 collect
> node scripts/collect.mjs

[수집] 연습 모드(fixtures) 중복 제거 후 11건, 새 글 0건 (발췌 있음 0, 발췌 없음 0)
```

확인용 질의(로컬 DB, 실제 실행):

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "select source, count(*), sum(case when has_excerpt then 1 else 0 end) as with_excerpt from trends group by source order by source"
```

```text
  source  | count | with_excerpt 
----------+-------+--------------
 geeknews |     6 |            5
 velopers |     5 |            3
(2개 행)
```

실제 공개 피드로 `--dry-run`(DB 없이, 2026-12-06 실행): `중복 제거 후 40건, 새 글 40건 (발췌 있음 40, 발췌 없음 0)`, 피드마다 20건씩. 글 제목은 날마다 바뀌므로 싣지 않습니다.

## ch04: 첫 글

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `scripts/write.mjs` | 후보 읽기 → 발췌 있는 것만 → 고르기 → 쓰기 → 저장. `PUBLISH_MODE`(published 기본, draft)에 따라 상태를 정함 |
| `scripts/publish.mjs` | 초안 목록 보기, `npm run publish -- <슬러그>`로 초안 공개 |
| `scripts/lib/ai.mjs` | `fetch`로 Gemini OpenAI 호환 주소 호출. 연습 모드면 `fixtures/ai/<task>.txt` |
| `scripts/lib/prompts.mjs` | 고르기·쓰기 프롬프트(모든 프롬프트를 이 파일에) |
| `scripts/lib/post.mjs` | AI 답 읽기(`parsePick`, `parsePost`), `makeSlug`, `publishMode` |
| `fixtures/ai/pick.txt`, `fixtures/ai/write.txt` | 연습용 고정 응답. `write.txt`에는 6·7장에서 잡을 문제를 일부러 넣음 |
| `test/post.test.mjs`, `test/scripts-smoke.test.mjs` | 답 읽기 테스트, 연습 모드로 스크립트를 실제로 돌리는 테스트 |
| `.env.example` | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_LIGHT_MODEL`, `PUBLISH_MODE` |

모델 기본값: 글쓰기 `gemini-3.8-flash`, 고르기 `gemini-3.5-flash-lite`. 둘 다 환경 변수로 바꿉니다.

`fixtures/ai/write.txt`에 일부러 넣은 문제(6·7장 재료): 메타 선언("이번 글에서는 ... 살펴보겠습니다"), 금칙 표현("혁신적인", "주목할 만합니다"), "첫째/둘째/셋째" 열거, 원문에 없는 명령과 옵션(`pgvector-tune --memory-budget`), 원문에 없는 주소(`bench.vectorlab.dev`).

### 본문이 인용할 코드

- `scripts/write.mjs:11-13`: `PUBLISH_MODE`를 읽음. 사람 승인 없이 바로 공개할지, 초안으로 둘지 고르는 자리.
- `scripts/write.mjs:89-90`: 상태와 공개 시각을 모드에 따라 정함.
- `scripts/lib/post.mjs:47-55`: `publishMode`. 오타(`drfat`)를 조용히 published로 처리하지 않고 오류로 알림.
- `scripts/publish.mjs:22-33`: 초안만 골라(`.eq('status', 'draft')`) 공개. 없으면 실패로 알림.
- `scripts/write.mjs:38-44`: 발췌 있는 글만, 2건 미만이면 오늘은 쉼(exit 0).
- `scripts/write.mjs:46-56`: 최근 7일 글 제목을 읽어 프롬프트에 넣음.
- `scripts/write.mjs:58-72`: 고르기는 가벼운 모델. 답을 못 읽으면 앞의 두 건(경고를 남김).
- `scripts/write.mjs:74-81`: 쓰기. 재료는 고른 글의 발췌뿐.
- `scripts/lib/ai.mjs:6-12`: 주소와 모델 이름(환경 변수 우선).
- `scripts/lib/ai.mjs:14-26`: 실제 호출 사이 최소 4초.
- `scripts/lib/ai.mjs:34-57`: `chat`. 연습 모드 분기(35행), Bearer 인증(43행).
- `scripts/lib/prompts.mjs:26-31`: 지어내지 말라는 시스템 프롬프트.
- `scripts/lib/post.mjs:16-33`: 구분선 형식 답 읽기. 제목이나 본문이 없으면 오류.

### 독자가 칠 명령과 출력

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 node scripts/write.mjs --dry-run   # DB 없이 연습
```

```text
[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 0편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:
이번 글에서는 벡터 검색과 관련된 세 가지 소식을 살펴보겠습니다. 세 편 모두 인덱스를 만드는 명령보다 그 앞뒤의 준비가 결과를 정한다는 점을 보여 줍니다.
...
```

(연습 모드 출력. `...` 아래는 본문 앞 400자가 이어지는 부분을 줄인 것. 슬러그의 날짜는 실행한 날의 한국 날짜) `SKIP_ENV_FILE=1`은 `.env.local`을 읽지 않게 하는 스위치입니다. DB 설정 없이 돌려 '최근 7일 글'이 0편으로 나옵니다. `.env.local`이 있는 상태에서 붙이지 않으면 DB에서 후보와 최근 글을 읽어 그 수가 달라질 수 있습니다.

로컬 DB에 저장(연습 모드, 실제 실행). 그 전에 `MOCK_AI=1 npm run collect`로 후보를 넣어 두었습니다.

```bash
MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 1편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
[작성] 저장했습니다: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

```bash
npm run check-db
```

```text

> solo-blog-starter@0.1.0 check-db
> node scripts/check-db.mjs

서비스 롤: 3편 (초안 포함)
anon     : 2편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

같은 날 연습 모드로 한 번 더 돌리면 고정 응답이라 제목과 슬러그가 같아서 저장이 실패합니다. 덮어쓰지 않고 실패로 알리게 한 것입니다(실제 실행, 종료 코드 1). (오류 위치의 경로는 `/path/to/solo-blog-starter`로 바꿔 적었습니다.)

```bash
MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 2편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
file:///path/to/solo-blog-starter/scripts/write.mjs:102
  if (error) throw new Error(`저장 실패: ${error.message}`);
                   ^

Error: 저장 실패: duplicate key value violates unique constraint "posts_slug_key"
    at file:///path/to/solo-blog-starter/scripts/write.mjs:102:20
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)

Node.js v26.13.0
```

실제 Gemini로 돌리려면 `.env.local`에 `GEMINI_API_KEY`를 넣고 `MOCK_AI` 없이 `npm run write`. 저장소를 만들 때는 실제 호출을 하지 않았습니다(`docs/real-run-checklist.md`).

### 사람이 보고 공개하기: `PUBLISH_MODE=draft`

AI가 쓴 글을 사람 확인 없이 바로 공개하는 것이 기본(`published`)입니다. 불안하면 `PUBLISH_MODE=draft`로 두고, 읽어 본 뒤 직접 공개합니다. 공개하는 방법은 둘입니다.

- Supabase 화면 → Table Editor → `posts`에서 그 글의 `status`를 `published`로 바꾸고 `published_at`을 채움
- `npm run publish -- <슬러그>` (`node scripts/publish.mjs <슬러그>`와 같음)

로컬 DB(연습 모드, 실제 실행). 위에서 저장한 글을 지운 뒤 초안으로 다시 썼습니다.

```bash
PUBLISH_MODE=draft MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 1편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (draft)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
[작성] 저장했습니다: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
[작성] 초안입니다. 읽어 보고 공개하려면: npm run publish -- 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

```bash
npm run check-db
```

```text

> solo-blog-starter@0.1.0 check-db
> node scripts/check-db.mjs

서비스 롤: 3편 (초안 포함)
anon     : 1편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

```bash
npm run publish                 # 초안 목록
```

```text

> solo-blog-starter@0.1.0 publish
> node scripts/publish.mjs

[공개] 초안 2편
  2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들  벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
  아직-공개하지-않은-초안  아직 공개하지 않은 초안
```

```bash
npm run publish -- 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

```text

> solo-blog-starter@0.1.0 publish
> node scripts/publish.mjs 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들

[공개] 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들 → /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

```bash
npm run check-db
```

```text

> solo-blog-starter@0.1.0 check-db
> node scripts/check-db.mjs

서비스 롤: 3편 (초안 포함)
anon     : 2편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

같은 슬러그로 한 번 더 공개하면(종료 코드 1):

```text

> solo-blog-starter@0.1.0 publish
> node scripts/publish.mjs 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들

[공개] 초안 중에 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 가 없습니다. 슬러그를 확인하거나, 이미 공개된 글인지 보세요.
```

`PUBLISH_MODE`를 잘못 쓰면(종료 코드 1, 글을 쓰기 전에 멈춤). (오류 위치의 경로는 `/path/to/solo-blog-starter`로 바꿔 적었습니다.)

```bash
PUBLISH_MODE=drfat MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

file:///path/to/solo-blog-starter/scripts/lib/post.mjs:52
    throw new Error(`PUBLISH_MODE 는 published 또는 draft 입니다(지금 값: ${value})`);
          ^

Error: PUBLISH_MODE 는 published 또는 draft 입니다(지금 값: drfat)
    at publishMode (file:///path/to/solo-blog-starter/scripts/lib/post.mjs:52:11)
    at file:///path/to/solo-blog-starter/scripts/write.mjs:13:14
    at ModuleJob.run (node:internal/modules/esm/module_job:569:25)
    at async node:internal/modules/esm/loader:650:26
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:105:5)

Node.js v26.13.0
```

## ch05: 매일 자동

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `.github/workflows/daily.yml` | 매일 22:40 UTC(07:40 KST) 예약 + 수동 실행(dry_run 선택). 수집 → 작성. `PUBLISH_MODE`는 Variable |
| `scripts/lib/summary.mjs` | `GITHUB_STEP_SUMMARY` 파일에 마크다운 덧붙이기 |
| `scripts/collect.mjs`, `scripts/write.mjs` | 결과를 실행 요약에 남김 |
| `test/summary.test.mjs` | 요약 파일 쓰기 테스트 |
| `docs/real-run-checklist.md` | 실제 계정으로 확인할 것(새 문서) |
| `README.md` | 연습 모드, Secrets 등록 표 |

### 본문이 인용할 코드

- `.github/workflows/daily.yml:4-6`: 예약 시각. 정시를 피해 40분으로 잡은 이유(주석).
- `.github/workflows/daily.yml:7-12`: 수동 실행과 dry_run 입력.
- `.github/workflows/daily.yml:16-18`: `ubuntu-24.04` 고정과 `timeout-minutes: 20`.
- `.github/workflows/daily.yml:19-29`: Secrets는 키, Variables는 모델 이름과 `PUBLISH_MODE`. `DRY_RUN_FLAG` 한 줄로 dry_run 처리(29행).
- `scripts/lib/summary.mjs:5-9`: 로컬에서는 아무것도 하지 않는 요약 함수.
- `scripts/write.mjs:109-116`: 작성 결과 요약(제목, 주소, 고른 글, 주장, 분량).

### 독자가 칠 명령과 출력

Actions를 돌리기 전에 로컬에서 실행 요약을 흉내 낼 수 있습니다(연습 모드, 실제 실행). 이때 생기는 `summary.md`는 `.gitignore`에 들어 있어 `git status`에 나오지 않습니다.

```bash
MOCK_AI=1 GITHUB_STEP_SUMMARY=summary.md SKIP_ENV_FILE=1 sh -c 'node scripts/collect.mjs --dry-run > /dev/null && node scripts/write.mjs --dry-run > /dev/null' && cat summary.md
```

```text
### 수집
- 새 글 11건 (발췌 있음 8, 발췌 없음 3) (dry-run, 저장 안 함)

### 작성
- 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
- 주소: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published) (dry-run, 저장 안 함)
- 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
- 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
- 본문 1032자, 태그 pgvector, HNSW, 벡터 검색, Postgres
```

```bash
git status --short
```

출력 없음(실제 실행).

워크플로 자체는 저장소를 만들 때 GitHub에서 돌려 보지 않았습니다. YAML을 읽어 구조(예약·수동 실행, 단계 5개: checkout, setup-node, npm ci, 수집, 작성)만 확인했습니다. 실제 실행 화면은 `docs/real-run-checklist.md` 4번.

## ch06: 문체 점검

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `scripts/lib/style.mjs` | 금칙 표현, 글 소개 문장(메타 선언), "첫째/둘째" 열거, 엠대시 검사와 교정 지시 |
| `scripts/lib/prompts.mjs` | `buildRewritePrompt`: 처음 프롬프트 + 이전 초안 + 교정 지시 |
| `scripts/write.mjs` | 기준을 넘으면 한 번 다시 쓰기. 더 나빠지면 처음 글. 결과를 `style` 열에 저장 |
| `supabase/migrations/003_post_style.sql` | `posts.style jsonb` |
| `fixtures/ai/rewrite.txt` | 연습용 다시 쓴 글(기준 통과) |
| `test/style.test.mjs` | 검사, 코드 블록 제외, 교정 지시, 연습용 초안과 다시 쓴 글 비교 |

### 본문이 인용할 코드

- `scripts/lib/style.mjs:5-15`: 금칙 표현 목록. 운영하며 늘려 가는 목록.
- `scripts/lib/style.mjs:17-24`: 메타 선언, 열거, 엠대시 정규식. 엠대시는 코드에 글자 대신 `\u2014`로.
- `scripts/lib/style.mjs:26-27`: 종류별 허용 개수(`LIMITS`). 열거만 1번 봐줌.
- `scripts/lib/style.mjs:31-33`: 코드 블록과 인라인 코드를 빼고 검사.
- `scripts/lib/style.mjs:57-69`: 교정 지시. 걸린 것만 적으면 다른 금칙으로 바꿔 쓰는 일이 생겨서 마지막 줄에서 모두 다시 금지.
- `scripts/write.mjs:82-105`: 한 번만 다시 쓰고, 다시 쓴 글이 더 나쁘면 처음 글을 씀.
- `scripts/write.mjs:115-116`: 점검 결과를 글과 함께 저장.

### 독자가 칠 명령과 출력

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 node scripts/write.mjs --dry-run
```

```text
[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 0편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[문체] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3. 교정 지시를 붙여 한 번 다시 씁니다.
[문체] 다시 쓴 글: 기준 통과
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1053자
[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:
벡터 검색 인덱스를 만드는 명령은 한 줄입니다. 그런데 이번 주에 올라온 기록 세 편은 모두 그 한 줄의 앞뒤에서 결과가 갈렸다고 말합니다.
...
```

(연습 모드 출력. 처음 초안은 `fixtures/ai/write.txt`, 다시 쓴 글은 `fixtures/ai/rewrite.txt`. `...` 아래는 본문 앞부분을 줄인 것)

다시 쓰게 할 때 프롬프트 끝에 붙는 교정 지시(연습용 초안 기준, 실제 출력):

```bash
node -e 'import("./scripts/lib/style.mjs").then(async (s) => { const p = await import("./scripts/lib/post.mjs"); const fs = await import("node:fs"); const d = p.parsePost(fs.readFileSync("fixtures/ai/write.txt", "utf8")); console.log(s.buildFixInstruction(s.checkStyle(d.content).problems)); })'
```

```text
## 문체 교정 지시
이전 초안의 주제와 주장, 링크는 그대로 두고 아래만 고쳐 다시 쓰세요.
- 다음 표현을 빼고 구체적인 사실로 바꾸세요: 혁신적인, 주목할 만합니다
- 글을 소개하는 문장을 지우고 첫 문장부터 사실을 쓰세요: 이번 글에서는, 살펴보겠습니다
- "첫째/둘째" 대신 항목 이름으로 시작하는 문장으로 바꾸세요 (3곳)
- 다시 쓸 때도 금칙 표현, 글 소개 문장, 번호 열거, 긴 줄표는 쓰지 마세요.
```

로컬 DB(마이그레이션 003 적용 뒤, 연습 모드, 실제 실행). 클라우드 DB라면 SQL Editor에서 `003_post_style.sql`을 실행합니다.

```bash
MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 1편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[문체] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3. 교정 지시를 붙여 한 번 다시 씁니다.
[문체] 다시 쓴 글: 기준 통과
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1053자
[작성] 저장했습니다: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

확인용 질의: 저장된 점검 결과를 봅니다(저장소에는 넣지 않은 질의, 로컬 DB, 실제 실행). `-x`는 한 열씩 펼쳐 보이게 하는 psql 옵션입니다.

```sql
select style from posts where style is not null;
```

```text
-[ RECORD 1 ]------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
style | {"final": [], "first": [{"kind": "banned", "items": ["혁신적인", "주목할 만합니다"], "label": "금칙 표현"}, {"kind": "meta", "items": ["이번 글에서는", "살펴보겠습니다"], "label": "글 소개 문장"}, {"kind": "enumeration", "items": ["첫째", "둘째", "셋째"], "label": "번호 열거"}], "verdict": "pass", "rewritten": true}
```

## ch07: 고장 대비

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `scripts/lib/ai.mjs` | 폴백 체인(`GEMINI_MODEL_FALLBACKS`, 기본 gemini-3.6-flash → gemini-3.5-flash-lite), 모델마다 2번 시도, Retry-After 존중, 요청 120초 제한, 400·401은 바로 멈춤 |
| `scripts/lib/grounding.mjs` | 코드 블록 속 주소와 처음 보는 도구의 옵션이 원문에 있는지 검사 |
| `scripts/write.mjs` | 고르기·쓰기·다시 쓰기에 폴백 연결. 문체와 근거를 함께 점검. 다시 쓰기가 실패하면 첫 초안. 근거 없는 코드가 남으면 `draft`로 저장 |
| `.github/workflows/daily.yml` | `concurrency`(겹쳐 돌지 않게), 수집 단계 `continue-on-error`, `GEMINI_MODEL_FALLBACKS` 변수 |
| `.env.example` | `GEMINI_MODEL_FALLBACKS` |
| `test/ai.test.mjs` | 가짜 `fetch`로 폴백·재시도 5가지, 폴백 기본값 확인 |
| `test/grounding.test.mjs` | 근거 검사 4가지 |

"실패해도 다음 날은 돈다"를 이렇게 나눠 맡겼습니다.

- 피드 하나가 실패해도 나머지로 수집(3장 `fetchAllFeeds`), 피드가 모두 실패해도 작성 단계는 돎(`continue-on-error`).
- 모델 하나가 과부하면 다음 모델(`chat`의 체인), 다시 쓰기가 실패하면 첫 초안(`write.mjs`의 `catch`).
- 응답 없이 멈춘 요청은 120초에서 끊고, 잡 전체는 20분에서 끊음. 남는 상태(잠금 파일 등)가 없어 다음 날 예약 실행은 그대로 돎.
- 근거 없는 코드가 남은 글은 공개하지 않고 `draft`로 남김. 실패로 끝내지 않으므로 다음 날 실행에 영향이 없음.

### 본문이 인용할 코드

- `scripts/lib/ai.mjs:8-17`: 폴백 모델 목록을 환경 변수로.
- `scripts/lib/ai.mjs:19-28`: 재시도 간격, 상한, 모델당 시도 횟수, 요청 제한 시간, 다시 해 볼 만한 상태 코드.
- `scripts/lib/ai.mjs:80-86`: Retry-After 읽기. 헤더가 없을 때 `Number(null)`이 0이 되는 함정을 피함(`header === null` 확인).
- `scripts/lib/ai.mjs:91-103`: `callWithRetry`. `Math.min(서버가 준 시간 ?? 기본값 × 시도, 60초)`.
- `scripts/lib/ai.mjs:105-125`: `chat`의 체인. 400·401은 바로 멈춤(120행).
- `scripts/lib/grounding.mjs:4-15`: 자리표시자 주소, 흔한 도구 목록, 셸 블록만 옵션 검사.
- `scripts/lib/grounding.mjs:22-47`: `findUngrounded`.
- `scripts/write.mjs:90-102`: 문체와 근거를 한 번에 보는 `review`.
- `scripts/write.mjs:113-134`: 다시 쓰기와 실패 시 첫 초안.
- `scripts/write.mjs:136-149`: 근거 없는 코드가 남으면 `draft`, 남은 것이 없으면 `PUBLISH_MODE`(4장)를 따름(140행).

### 독자가 칠 명령과 출력

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 node scripts/write.mjs --dry-run
```

```text
[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 0편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[점검] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3. 교정 지시를 붙여 한 번 다시 씁니다.
  원문에 없음: pgvector-tune --index  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: pgvector-tune --memory-budget  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: bench.vectorlab.dev  (curl https://bench.vectorlab.dev/run)
[점검] 다시 쓴 글: 기준 통과
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1053자
[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:
벡터 검색 인덱스를 만드는 명령은 한 줄입니다. 그런데 이번 주에 올라온 기록 세 편은 모두 그 한 줄의 앞뒤에서 결과가 갈렸다고 말합니다.
...
```

(연습 모드 출력. `...` 아래는 본문 앞부분을 줄인 것)

다시 써도 근거 없는 코드가 남는 경우(실험: `rewrite.txt`를 잠시 `write.txt`와 같게 바꿈, 연습 모드, 실제 실행):

```text
[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 0편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[점검] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3. 교정 지시를 붙여 한 번 다시 씁니다.
  원문에 없음: pgvector-tune --index  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: pgvector-tune --memory-budget  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: bench.vectorlab.dev  (curl https://bench.vectorlab.dev/run)
[점검] 다시 쓴 글: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3
[점검] 원문에 없는 코드가 남아 초안(draft)으로 저장합니다. 확인한 뒤 공개하세요.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (draft)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:
이번 글에서는 벡터 검색과 관련된 세 가지 소식을 살펴보겠습니다. 세 편 모두 인덱스를 만드는 명령보다 그 앞뒤의 준비가 결과를 정한다는 점을 보여 줍니다.
...
```

다시 쓰기가 실패하는 경우(실험: `rewrite.txt`를 잠시 치움, 연습 모드, 실제 실행). (오류 위치의 경로는 `/path/to/solo-blog-starter`로 바꿔 적었습니다.)

```text
[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 0편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[점검] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3. 교정 지시를 붙여 한 번 다시 씁니다.
  원문에 없음: pgvector-tune --index  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: pgvector-tune --memory-budget  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: bench.vectorlab.dev  (curl https://bench.vectorlab.dev/run)
[점검] 다시 쓰기 실패, 첫 초안을 씁니다: ENOENT: no such file or directory, open '/path/to/solo-blog-starter/fixtures/ai/rewrite.txt'
[점검] 원문에 없는 코드가 남아 초안(draft)으로 저장합니다. 확인한 뒤 공개하세요.
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (draft)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1032자
[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:
이번 글에서는 벡터 검색과 관련된 세 가지 소식을 살펴보겠습니다. 세 편 모두 인덱스를 만드는 명령보다 그 앞뒤의 준비가 결과를 정한다는 점을 보여 줍니다.
...
```

폴백과 재시도는 가짜 `fetch`로 확인합니다(실제 Gemini 호출 없음).

```bash
node --test test/ai.test.mjs
```

```text
[AI] m1 응답 503: error / 0초 뒤 다시 시도
[AI] m1 포기, 다음 모델로 넘어갑니다
[AI] m1 응답 429: error / 0초 뒤 다시 시도
✔ 503이 두 번 나면 다음 모델로 넘어간다 (12.266458ms)
[AI] m1 요청 실패: fetch failed / 0초 뒤 다시 시도
✔ 429는 Retry-After 만큼 기다렸다가 같은 모델로 다시 한다 (1.064584ms)
[AI] m1 응답 503: error / 0초 뒤 다시 시도
✔ 네트워크 오류도 다시 해 볼 만한 오류로 본다 (1.758042ms)
✔ 400은 다른 모델로 가도 같으니 바로 멈춘다 (0.3955ms)
[AI] m1 포기, 다음 모델로 넘어갑니다
[AI] m2 응답 503: error / 0초 뒤 다시 시도
[AI] m2 포기, 다음 모델로 넘어갑니다
✔ 모든 모델이 실패하면 마지막 오류를 알려 준다 (3.422542ms)
✔ 폴백 기본값은 무료 등급으로 확인한 모델이다(2026-12-05 가격 페이지 기준) (0.112375ms)
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 112.732792
```

(테스트에서는 기다리는 시간을 1ms로 줄임. 실제로는 모델마다 두 번까지 시도하므로(`ATTEMPTS_PER_MODEL = 2`), 첫 실패 뒤 한 번 기다립니다. 서버가 Retry-After를 주면 그만큼(상한 60초), 주지 않으면 기본 10초. 두 번째도 실패하면 기다리지 않고 다음 모델로 넘어갑니다. `[AI]` 경고 줄은 테스트가 끝나기 전에 찍히므로 `✔` 줄보다 먼저 보입니다. 괄호 속 시간은 실행마다 다름)

로컬 DB(연습 모드, 실제 실행):

```bash
MOCK_AI=1 npm run write
```

```text

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 1편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[점검] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3. 교정 지시를 붙여 한 번 다시 씁니다.
  원문에 없음: pgvector-tune --index  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: pgvector-tune --memory-budget  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: bench.vectorlab.dev  (curl https://bench.vectorlab.dev/run)
[점검] 다시 쓴 글: 기준 통과
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1053자
[작성] 저장했습니다: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들
```

확인용 질의(저장소에는 넣지 않은 질의, 실제 실행):

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "select status, style->'ungroundedFirst'->0->>'value' as first_ungrounded, jsonb_array_length(style->'ungroundedFinal') as final_count from posts where style is not null"
```

```text
  status   |   first_ungrounded    | final_count 
-----------+-----------------------+-------------
 published | pgvector-tune --index |           0
(1개 행)
```

## ch08: 트렌드 기록

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `supabase/migrations/004_trend_topics.sql` | `vector` 확장, `trends.embedding vector(1536)`, `trend_topics` 표(anon 읽기) |
| `scripts/lib/ai.mjs` | 요청 함수를 `postOnce`/`postWithRetry`로 나눠 `chat`과 `embed`가 함께 씀. `embed`: 20건씩, 분당 90건 간격, 1536차원 확인. 연습 모드 가짜 임베딩 |
| `scripts/lib/cluster.mjs` | 코사인 유사도, 평균 연결 병합(기준 0.66, 최대 12건), 대표 글, 묶음 유사도 |
| `scripts/lib/week.mjs` | 한국 시간 월요일 시작 주 계산 |
| `scripts/trends.mjs` | 그 주 글 읽기 → 빠진 임베딩만 만들기 → 묶기 → 그 주 기록을 지우고 새로 저장 |
| `src/lib/trends.ts`, `src/lib/trends-markdown.ts` | 주 목록, 주제 읽기, 마크다운 만들기 |
| `src/app/trends/page.tsx` | `/trends`: 주 선택(`?week=`) → 주제 목록 |
| `src/app/trends/export/route.ts` | `/trends/export?week=`: 마크다운 파일 내려받기 |
| `src/app/layout.tsx`, `src/app/globals.css` | 머리말에 "트렌드" 링크, 주 선택 칸 스타일 |
| `.github/workflows/daily.yml` | "트렌드 기록" 단계(`if: always()`, `continue-on-error`) |
| `fixtures/ai/embed-topics.json` | 연습 모드 가짜 임베딩이 쓰는 주제 낱말 |
| `test/trends.test.mjs`, `test/ai.test.mjs` | 묶기, 주 계산, 마크다운, 임베딩 묶음 요청 |

모델 기본값: 임베딩 `gemini-embedding-001`, `dimensions: 1536`. `GEMINI_EMBED_MODEL`로 바꾸지만 차원은 DB 열과 같아야 하므로 코드 상수(`EMBED_DIMENSIONS`)입니다.

### 본문이 인용할 코드

- `supabase/migrations/004_trend_topics.sql:4-7`: 확장 켜기와 `vector(1536)` 열.
- `scripts/lib/ai.mjs:132-138`: 임베딩 모델, 차원, 분당 요청 수. 묶어 보내도 글 하나를 요청 하나로 센다(주석 136행).
- `scripts/lib/ai.mjs:140-165`: `embed`. 묶음 사이 기다림(154행), `index`로 순서 맞추기, 차원 확인(157행), 묶음마다 `onBatch`.
- `scripts/lib/ai.mjs:167-185`: 연습 모드 가짜 임베딩. 진짜 뜻을 재지 않는다는 주석.
- `scripts/lib/cluster.mjs:1-3`: 평균 연결 병합을 한 문단으로 설명한 주석.
- `scripts/lib/cluster.mjs:28-43`: `clusterAverage`. 최대 크기(34행), 기준(36행).
- `scripts/lib/cluster.mjs:45-58`: 대표 글 고르기.
- `scripts/lib/week.mjs:5-10`: 한국 시간 월요일 계산(`(getUTCDay() + 6) % 7`).
- `scripts/trends.mjs:16-18`: 기준값과 "모델을 바꾸면 기준도 다시"라는 주석.
- `scripts/trends.mjs:44-45`: DB가 벡터를 글자로 돌려주므로 `JSON.parse`.
- `scripts/trends.mjs:55-90`: 빠진 임베딩만 만들고 묶음마다 저장. 중간에 멈추면 경고를 남기고 임베딩이 있는 글만 묶음.
- `scripts/trends.mjs:114-125`: 같은 주를 다시 만들면 지우고 새로.
- `src/app/trends/page.tsx:8-11`: `searchParams`도 Promise. 모르는 주면 최근 주.
- `src/app/trends/export/route.ts:4-16`: 라우트 핸들러로 파일 내려받기.

### 독자가 칠 명령과 출력

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 node scripts/trends.mjs --dry-run   # DB 없이 연습
```

```text
[트렌드] 2026-11-30 주: 글 11건
[트렌드] 임베딩 새로 만들기: 11건
[트렌드] 묶음 2개, 혼자인 글 6건 (기준 0.66, 묶음 최대 12건)
  3건 (유사도 0.883) 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
    - [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  2건 (유사도 0.91) AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
[트렌드] --dry-run: DB에 쓰지 않았습니다.
```

(연습 모드 출력. 가짜 임베딩이라 유사도 숫자는 실제 모델과 다릅니다. 주 날짜는 실행한 날이 든 주)

로컬 DB(마이그레이션 004 적용 뒤, `MOCK_AI=1 npm run collect`로 후보를 넣은 다음, 연습 모드, 실제 실행). 클라우드라면 SQL Editor에서 004를 실행합니다. 두 번째 실행은 저장해 둔 임베딩을 다시 써서 "임베딩 새로 만들기" 줄이 없습니다.

```bash
MOCK_AI=1 npm run trends
```

```text

> solo-blog-starter@0.1.0 trends
> node scripts/trends.mjs

[트렌드] 2026-11-30 주: 글 11건
[트렌드] 임베딩 새로 만들기: 11건
[트렌드] 묶음 2개, 혼자인 글 6건 (기준 0.66, 묶음 최대 12건)
  3건 (유사도 0.883) 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
    - [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  2건 (유사도 0.91) AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
[트렌드] 2026-11-30 주 기록 2개를 저장했습니다.
```

```bash
MOCK_AI=1 npm run trends
```

```text

> solo-blog-starter@0.1.0 trends
> node scripts/trends.mjs

[트렌드] 2026-11-30 주: 글 11건
[트렌드] 묶음 2개, 혼자인 글 6건 (기준 0.66, 묶음 최대 12건)
  3건 (유사도 0.883) 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
    - [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  2건 (유사도 0.91) AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
[트렌드] 2026-11-30 주 기록 2개를 저장했습니다.
```

확인용 질의(실제 실행):

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "select count(*) filter (where embedding is not null) as with_embedding, vector_dims((array_agg(embedding))[1]) as dims from trends"
```

```text
 with_embedding | dims 
----------------+------
             11 | 1536
(1개 행)
```

화면(로컬 DB, 실제 실행): `/trends`에 주제 2개. 내려받기와 잘못된 주:

```bash
curl -s -D - 'http://localhost:3000/trends/export?week=2026-11-30'
```

```text
HTTP/1.1 200 OK
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
content-disposition: attachment; filename="trends-2026-11-30.md"
content-type: text/markdown; charset=utf-8
Date: Sun, 06 Dec 2026 05:46:32 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

# 2026-11-30 주 트렌드 기록

주제 2개

## 벡터 검색 결과가 이상할 때 먼저 볼 세 가지

글 3건, 묶음 유사도 0.883, 출처 geeknews, velopers

- [Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록](https://news.example.org/topic?id=101) (geeknews)
- [벡터 검색 결과가 이상할 때 먼저 볼 세 가지](https://blog.example.com/vector-search-debug) (velopers)
- [pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나](https://news.example.org/topic?id=102) (geeknews)

## AI 코딩 에이전트가 쓴 테스트를 믿어도 될까

글 2건, 묶음 유사도 0.91, 출처 geeknews

- [AI 코딩 에이전트가 쓴 테스트를 믿어도 될까](https://news.example.org/topic?id=103) (geeknews)
- [에이전트가 만든 테스트, 이렇게 검토합니다](https://blog.example.com/agent-test-review) (geeknews)
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:3000/trends/export?week=x'
```

```text
400
```

### 키는 하나, 한도에 걸리면 다음 실행에서 이어 가기

API 키는 하나만 씁니다. 여러 키를 돌려 무료 한도를 늘리는 코드(키 목록, 다음 키로 넘기기)는 넣지 않았습니다. 한도(429)에 걸리면 7장의 재시도가 Retry-After만큼 기다리고, 그래도 안 되면 그 실행은 멈춥니다. 임베딩은 20건 묶음마다 바로 DB에 저장하므로(`onBatch`), 멈춘 뒤 다음 실행(내일 예약 실행이나 같은 주를 다시 돌린 것)은 아직 임베딩이 없는 글만 만듭니다. 멈춰도 그날 기록은 임베딩이 있는 글만으로 만듭니다.

- `scripts/lib/ai.mjs:99-101`: `requireKey` 위 주석. 키를 하나만 쓰는 이유.
- `scripts/lib/ai.mjs:140-142`: `embed(texts, { onBatch })`. 묶음 하나가 끝날 때마다 부르는 콜백.
- `scripts/trends.mjs:55-90`: `onBatch`에서 바로 저장, 실패하면 경고를 남기고 임베딩이 있는 글만 묶음.
- `test/ai.test.mjs`의 마지막 테스트: 두 번째 묶음에서 실패해도 첫 묶음 20건은 `onBatch`로 넘어감.

위 DB에 이어서, 글 11건 중 5건의 임베딩을 지우고 다시 돌리면 그 5건만 새로 만듭니다(멈춘 다음 날과 같은 상황, 실제 실행).

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "update trends set embedding = null where id % 2 = 0"
```

```text
UPDATE 5
```

```bash
MOCK_AI=1 npm run trends
```

```text

> solo-blog-starter@0.1.0 trends
> node scripts/trends.mjs

[트렌드] 2026-11-30 주: 글 11건
[트렌드] 임베딩 새로 만들기: 5건
[트렌드] 묶음 2개, 혼자인 글 6건 (기준 0.66, 묶음 최대 12건)
  3건 (유사도 0.883) 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
    - [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  2건 (유사도 0.91) AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
[트렌드] 2026-11-30 주 기록 2개를 저장했습니다.
```

## ch09: 운영

코드는 바꾸지 않았습니다. 문서만 더했습니다.

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `docs/operations.md` | 비용 표, 약관에서 꼭 볼 것, 바로 공개할지 보고 공개할지(`PUBLISH_MODE`), 키 관리 표(키는 하나만), 고장 났을 때 보는 곳(증상별), 초안 공개(`npm run publish`, SQL), 주간·월간 체크리스트 |
| `README.md` | 운영 문서 링크 |

### 본문이 인용할 곳

- `docs/operations.md`의 "키 관리" 표: 어떤 키를 어디에 두고 어디에 두면 안 되는지. `NEXT_PUBLIC_` 이름의 의미.
- "고장 났을 때 보는 곳" 표: 증상 → 먼저 볼 곳 → 흔한 원인. 1~8장의 실행 요약, `draft` 저장, Retry-After와 이어짐.
- "바로 공개할지, 사람이 보고 공개할지": 자동 발행의 위험과 `PUBLISH_MODE=draft`라는 선택지.
- "키 관리"의 키 하나 규칙: 여러 키를 돌려 한도를 늘리지 않고, 한도에 걸리면 다음 실행에서 이어 감.
- "자주 하는 손일": `npm run publish -- <슬러그>`와 SQL로 초안 공개.

### 독자가 칠 명령과 출력

9장에서 새로 실행하는 명령은 없습니다. 고장 원인을 찾을 때는 단계를 `--dry-run`으로 로컬에서 다시 돌립니다(출력은 3·4·8장과 같음).

```bash
npm audit   # 의존성 보안 알림 확인(월간 체크리스트)
```

```text
found 0 vulnerabilities
```

처음에는 Next.js 16.2.12로 만들었는데 `npm audit`가 16.2.x 전체(16.4.4 이하)에 critical·high 알림을 보고해서(수정 버전 16.5.0), 1장부터 모든 태그를 16.5.0으로 올렸습니다. 위 출력은 올린 뒤 ch09에서 돌린 것이고, 다른 태그도 모두 같았습니다(2026-12-06).

0장(준비)에서 저장소를 받은 뒤 확인용으로 돌리는 전체 테스트(ch09, 실제 실행). 괄호 속 시간은 실행마다 다르고, 테스트 파일 여러 개가 함께 돌기 때문에 `[AI]` 경고 줄이 끼어드는 자리도 실행마다 조금 달라질 수 있습니다.

```bash
npm test
```

```text

> solo-blog-starter@0.1.0 test
> node --test test/*.test.mjs

[AI] m1 응답 503: error / 0초 뒤 다시 시도
[AI] m1 포기, 다음 모델로 넘어갑니다
[AI] m1 응답 429: error / 0초 뒤 다시 시도
✔ 503이 두 번 나면 다음 모델로 넘어간다 (14.233208ms)
[AI] m1 요청 실패: fetch failed / 0초 뒤 다시 시도
✔ 429는 Retry-After 만큼 기다렸다가 같은 모델로 다시 한다 (1.482333ms)
✔ 네트워크 오류도 다시 해 볼 만한 오류로 본다 (1.947708ms)
✔ 400은 다른 모델로 가도 같으니 바로 멈춘다 (0.553458ms)
[AI] m1 응답 503: error / 0초 뒤 다시 시도
[AI] m1 포기, 다음 모델로 넘어갑니다
[AI] m2 응답 503: error / 0초 뒤 다시 시도
[AI] m2 포기, 다음 모델로 넘어갑니다
[임베딩] 20/25
✔ 모든 모델이 실패하면 마지막 오류를 알려 준다 (3.769333ms)
[임베딩] 25/25
[임베딩] 20/25
✔ 임베딩은 20건씩 나눠 보내고, 1536차원을 요청한다 (1.905958ms)
✔ 임베딩이 중간에 실패해도 끝난 묶음은 onBatch로 넘겨 저장할 수 있다 (2.261792ms)
✔ 폴백 기본값은 무료 등급으로 확인한 모델이다(2026-12-05 가격 페이지 기준) (0.06575ms)
✔ 주소에서 해시와 utm_ 파라미터만 뗀다 (0.420458ms)
✔ 발췌가 80자 미만이거나 확인 페이지면 발췌 없음으로 표시한다 (0.346792ms)
✔ 주소나 제목이 같으면 하나만 남긴다 (0.618083ms)
✔ 연습용 피드를 읽으면 중복 1건이 합쳐져 11건이 남는다 (18.034666ms)
✔ 원문에 없는 주소와 처음 보는 도구의 옵션을 찾는다 (1.457584ms)
✔ 원문에 있는 주소, 자리표시자 주소, 흔한 도구의 옵션은 넘어간다 (0.152125ms)
✔ SQL 블록의 -- 는 옵션으로 보지 않는다 (0.059958ms)
✔ 연습용 초안에서는 지어낸 옵션과 주소를 찾고, 다시 쓴 글에서는 찾지 않는다 (5.737541ms)
✔ 제목, 목록, 문단을 HTML로 바꾼다 (0.872875ms)
✔ 본문의 HTML 태그는 글자로 남는다 (0.138292ms)
✔ http(s) 링크만 a 태그가 된다 (0.1145ms)
✔ 코드 블록 안은 꾸밈을 바꾸지 않는다 (0.045375ms)
✔ 한국어 슬러그를 풀고, 잘못된 표기는 그대로 둔다 (0.058292ms)
✔ 마이그레이션으로 만든 표는 모두 RLS를 켠다 (0.513667ms)
✔ anon에게 쓰기 정책을 주지 않는다 (0.110208ms)
✔ 고르기 답에서 번호와 주장을 읽고, 없는 번호와 중복은 버린다 (0.893167ms)
✔ 구분선 형식의 답을 제목, 태그, 요약, 본문으로 나눈다 (0.65ms)
✔ 제목이나 본문이 없으면 오류를 낸다 (0.224333ms)
✔ 슬러그는 한국 날짜와 제목으로 만든다 (3.203625ms)
✔ 고르기 프롬프트에 최근 글 제목이 들어간다 (0.172917ms)
✔ PUBLISH_MODE: 비우면 published, draft는 그대로, 다른 값은 오류 (0.063458ms)
✔ collect --dry-run 이 연습 피드를 읽는다 (148.609791ms)
✔ write --dry-run 이 고정 응답으로 글을 만든다 (131.92025ms)
✔ PUBLISH_MODE=draft 면 초안으로 만든다 (124.78275ms)
✔ trends --dry-run 이 가짜 임베딩으로 두 주제를 묶는다 (126.924833ms)
✔ 금칙 표현, 글 소개 문장, 번호 열거, 엠대시를 찾는다 (1.379541ms)
✔ 열거는 한 번까지 봐준다 (0.106709ms)
✔ 코드 블록 안은 보지 않는다 (0.0565ms)
✔ 교정 지시는 걸린 것을 적고, 네 가지를 모두 다시 금지한다 (0.128875ms)
✔ 연습용 초안은 기준을 넘고, 다시 쓴 글은 통과한다 (6.0995ms)
✔ GITHUB_STEP_SUMMARY 가 있으면 그 파일에 덧붙이고, 없으면 아무것도 하지 않는다 (3.5215ms)
✔ 코사인 유사도: 같은 방향 1, 직각 0 (0.373333ms)
✔ 평균 유사도가 기준 이상인 것끼리 묶는다 (0.39975ms)
✔ 묶음이 최대 크기를 넘지 않는다 (0.100084ms)
✔ 대표 글은 묶음의 다른 글과 가장 비슷한 글이다 (0.087583ms)
✔ 주는 한국 시간 월요일에 시작한다 (1.552125ms)
✔ 한 주의 기록을 마크다운으로 바꾼다 (0.165542ms)
ℹ tests 45
ℹ suites 0
ℹ pass 45
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 713.842666
```

## 처음부터 끝까지 한 번에 (새 로컬 DB, 연습 모드)

저장소를 마무리하며 로컬 DB를 `npx supabase db reset`으로 비우고(마이그레이션 001~004와 `seed.sql`을 한 번에 적용) 마지막 코드로 전체 흐름을 돌렸습니다(실제 실행).

```bash
npx supabase db reset
export MOCK_AI=1; npm run collect && npm run write && npm run trends && npm run check-db
```

`db reset` 출력 중 마이그레이션 부분:

```text
...
Seeding globals from roles.sql...
Applying migration 001_posts.sql...
Applying migration 002_trends.sql...
Applying migration 003_post_style.sql...
Applying migration 004_trend_topics.sql...
Seeding data from supabase/seed.sql...
...
```

이어지는 출력:

```text

> solo-blog-starter@0.1.0 collect
> node scripts/collect.mjs

[수집] 연습 모드(fixtures) 중복 제거 후 11건, 새 글 11건 (발췌 있음 8, 발췌 없음 3)
  ○ [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
  ○ [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  ○ [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
  × [geeknews] 새 터미널 앱 공개
  ○ [geeknews] Show: 혼자 만든 RSS 읽기 도구
  ○ [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
  ○ [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
  ○ [velopers] GitHub Actions 예약 실행이 늦게 도는 이유
  ○ [velopers] Next.js 16에서 동적 라우트 params 다루기
  × [velopers] 지난주 밋업 후기
  × [velopers] 확인 페이지만 수집된 글
[수집] 11건 저장했습니다.

> solo-blog-starter@0.1.0 write
> node scripts/write.mjs

[작성] 후보 11건 중 발췌 있는 글 8건
[작성] 최근 7일 글 1편과 겹치지 않게 씁니다
[작성] 고른 글: Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록 / pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나 / 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
[작성] 주장: 벡터 검색의 품질은 인덱스를 만드는 순간보다 메모리와 임베딩 설정을 맞춰 두는 준비에서 갈립니다.
[점검] 기준 초과: 금칙 표현 2, 글 소개 문장 2, 번호 열거 3, 원문에 없는 코드 3. 교정 지시를 붙여 한 번 다시 씁니다.
  원문에 없음: pgvector-tune --index  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: pgvector-tune --memory-budget  (pgvector-tune --index hnsw --memory-budget 2GB)
  원문에 없음: bench.vectorlab.dev  (curl https://bench.vectorlab.dev/run)
[점검] 다시 쓴 글: 기준 통과
[작성] 제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들
[작성] 슬러그: 2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들 (published)
[작성] 태그: pgvector, HNSW, 벡터 검색, Postgres / 본문 1053자
[작성] 저장했습니다: /blog/2026-12-06-벡터-검색-인덱스-만들기-전에-맞춰-둘-것들

> solo-blog-starter@0.1.0 trends
> node scripts/trends.mjs

[트렌드] 2026-11-30 주: 글 11건
[트렌드] 임베딩 새로 만들기: 11건
[트렌드] 묶음 2개, 혼자인 글 6건 (기준 0.66, 묶음 최대 12건)
  3건 (유사도 0.883) 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] Postgres에서 벡터 검색 인덱스를 처음 만들어 본 기록
    - [velopers] 벡터 검색 결과가 이상할 때 먼저 볼 세 가지
    - [geeknews] pgvector HNSW 인덱스에 메모리를 얼마나 줘야 하나
  2건 (유사도 0.91) AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] AI 코딩 에이전트가 쓴 테스트를 믿어도 될까
    - [geeknews] 에이전트가 만든 테스트, 이렇게 검토합니다
[트렌드] 2026-11-30 주 기록 2개를 저장했습니다.

> solo-blog-starter@0.1.0 check-db
> node scripts/check-db.mjs

서비스 롤: 3편 (초안 포함)
anon     : 2편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

## ch10: 트렌드 기록으로 책 쓰기

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `supabase/migrations/005_books.sql` | `books` 표(달, 상태, 제목, 주소, 메모). anon은 공개한 책만 읽음 |
| `scripts/lib/book.mjs` | 지난달과 그 달의 주 계산, 한 달치 마크다운, 집필 요청서, 다 쓴 책 폴더 점검(`checkBook`) |
| `scripts/book.mjs` | `request` → `start` → `check` → `publish`, 그리고 `list`, `next` |
| `.github/workflows/monthly.yml` | 매달 8일 08:10 KST에 지난달 책을 요청만 함 |
| `src/lib/books.ts`, `src/app/books/page.tsx` | 공개한 책 목록 화면. 머리말에 "책" 링크 |
| `fixtures/books/` | 연습용 한 달 기록(2026-11, 지어낸 글)과 손으로 만든 짧은 책 |
| `test/book.test.mjs` | 날짜 계산, 요청서, 점검 테스트 11개. `scripts-smoke`에 1개 더함(합계 57개) |

저술 하네스는 이 저장소에 들어 있지 않습니다. 원고, 그림, EPUB은 하네스 폴더에 생기고, 이 저장소에는 상태와 주소만 남습니다. 같은 하네스(v2.5.1)로 쓴 실제 책 8권의 폴더에 `check --dry-run`을 돌려 모두 통과하는 것을 확인했습니다(2026-12-23). 이 저장소가 만든 재료로 책을 처음부터 끝까지 쓰는 일은 아직 하지 않았습니다.

### 실행 결과 (연습 모드, DB 없음)

```text
$ SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- request 2026-11 --dry-run
[책] --dry-run: DB에 쓰지 않았습니다(2026-11 → queued).
[책] 2026-11 책 쓰기를 요청했습니다. 주제 3개
$ SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- start 2026-11 --dry-run
[책] --dry-run: DB에 쓰지 않았습니다(2026-11 → writing).
[책] 재료를 만들었습니다: books/2026-11/trends.md (주제 3개), books/2026-11/brief.md
[책] brief.md 의 저자와 독자를 고친 뒤, 저술 하네스 폴더에서 Claude Code를 열고 이렇게 부탁하세요.

  /path/to/solo-blog-starter/books/2026-11/brief.md 를 읽고 그 요청대로 책을 써 줘. 책 폴더 이름은 trend-2026-11 로 하고, 기획안이 나오면 내 승인을 기다려 줘.
$ SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- check 2026-11 fixtures/books/sample --dry-run
[책] 테스트를 맡긴 뒤에: 출처 링크 1개, 그림 1개
[책] --dry-run: DB에 쓰지 않았습니다(2026-11 → review).
[책] 점검을 통과했습니다. 이제 사람이 처음부터 끝까지 읽을 차례입니다.
```

`--dry-run`은 DB에만 쓰지 않습니다. `start`는 이때도 `books/2026-11/`에 파일 두 개를 만듭니다(git에는 들어가지 않음).

### 실행 결과 (로컬 DB, 연습 모드)

초기화한 DB에서 `collect → trends` 뒤에 돌렸습니다(2026-12-23). 아직 끝나지 않은 12월이라 경고가 나옵니다.

```text
$ npm run book -- request 2026-12
[책] 2026-12 은 마지막 주가 아직 끝나지 않았습니다. 지금까지의 기록만 들어갑니다.
[책] 2026-12 책 쓰기를 요청했습니다. 주제 2개
$ npm run book -- start 2026-12
[책] 재료를 만들었습니다: books/2026-12/trends.md (주제 2개), books/2026-12/brief.md
...
$ npm run book -- check 2026-12 /tmp/booktest/trend-2026-12
[책] 테스트를 맡긴 뒤에: 출처 링크 1개, 그림 1개
  × 원고에 (사실 확인 필요) 표시가 1곳 남아 있습니다
[책] 고칠 것이 1가지 있습니다. 고친 뒤 check 를 다시 돌리세요.
$ npm run book -- check 2026-12 fixtures/books/sample
[책] 테스트를 맡긴 뒤에: 출처 링크 1개, 그림 1개
[책] 점검을 통과했습니다. 이제 사람이 처음부터 끝까지 읽을 차례입니다.
$ npm run book -- publish 2026-12 https://example.com/trend-2026-12/
[책] 2026-12 책을 /books 에 올렸습니다: https://example.com/trend-2026-12/
$ npm run book -- list
[책] 1권
  2026-12  published  테스트를 맡긴 뒤에  https://example.com/trend-2026-12/
```

`publish` 전에는 anon 키로 `books`를 읽으면 빈 목록이고, 뒤에는 한 줄이 보입니다. anon 키로 넣으려 하면 `42501`(RLS 위반)로 막힙니다.

## 태그별 검증 결과

태그마다 새 작업 트리에 체크아웃해 `npm ci && npm run build && npm test`, `npm audit`, 그리고 ch02부터는 로컬 Supabase를 그 태그의 마이그레이션으로 `db reset`한 뒤 연습 모드 전체 실행(check-db, collect, write, trends 중 그 태그에 있는 것, ch04부터는 `PUBLISH_MODE=draft`로 쓰고 `publish`로 공개까지)을 돌렸습니다(2026-12-06, Next.js 16.5.0, Node 26.13, macOS). 모두 통과했고 `npm audit`는 모든 태그에서 0건입니다. 전체 실행 출력은 위 장별 출력과 같았습니다.

| 태그 | 테스트 수 | npm audit | 로컬 DB 전체 실행 |
|------|-----------|-----------|------------------|
| ch01 | 5 | 0건 | 해당 없음(DB 전) |
| ch02 | 7 | 0건 | 통과 |
| ch03 | 11 | 0건 | 통과 |
| ch04 | 20 | 0건 | 통과 |
| ch05 | 21 | 0건 | 통과 |
| ch06 | 26 | 0건 | 통과 |
| ch07 | 36 | 0건 | 통과 |
| ch08 | 45 | 0건 | 통과 |
| ch09 | 45 | 0건 | 통과 |
| ch10 | 57 | 0건 | 통과(2026-12-23) |

화면 스크린샷(ch01, ch02, ch04, ch07 공개 전후, ch08, ch10)은 책 저장소의 `handson/screens/`에 있습니다.
