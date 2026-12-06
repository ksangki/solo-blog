# 장별 변경 기록

책 본문을 쓸 때 보는 1차 자료입니다. 장마다 바꾼 파일, 본문이 인용할 코드 위치, 독자가 칠 명령과 실제로 실행해 얻은 출력을 적습니다.

- 줄 번호는 **그 장의 태그 기준**입니다. 뒤 장에서 파일이 바뀌면 줄 번호도 달라집니다.
- 출력은 저장소를 만들 때 실제로 실행해 얻은 것입니다. 연습 모드(`MOCK_AI=1`)나 로컬 DB에서 얻은 출력은 그렇다고 적었습니다. 시각·건수처럼 실행할 때마다 바뀌는 값은 독자 화면과 다를 수 있습니다.

## ch01: 뼈대

### 바꾼 파일

| 파일 | 내용 |
|------|------|
| `package.json` | next 16.5.0, react 19.2.9, typescript 5.9.3. `"type": "module"`, Node 22.18 이상 |
| `tsconfig.json`, `next.config.ts` | Next.js 기본 설정. `@/*` 별칭은 `src/*` |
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
- `src/lib/slug.ts:6-11`: `decodeURIComponent`를 `try`로 감싼 이유(잘못된 `%` 표기).
- `src/lib/markdown.ts:5-11`: HTML 특수 문자를 먼저 바꾸는 `escapeHtml`. AI가 쓴 글을 그대로 HTML로 넣지 않는 이유.
- `src/lib/markdown.ts:26`: 링크는 `http`, `https` 주소만.
- `src/lib/posts.ts:30`: 파일 이름 대신 front matter의 `slug`를 쓰는 이유(macOS의 한글 파일 이름 NFD 저장).

### 확인한 사실: 한국어 슬러그는 인코딩된 채로 들어온다

Next.js 16.5.0에서 `decodeSlug`를 빼고 `params.slug`를 그대로 로그로 찍어 보았습니다(실험 후 되돌림).

```text
GET /blog/%EC%B2%AB-%EA%B8%80-%EB%B8%94%EB%A1%9C%EA%B7%B8%EB%A5%BC-%EC%8B%9C%EC%9E%91%ED%95%98%EB%A9%B0  -> 404
RAW_SLUG %EC%B2%AB-%EA%B8%80-...%ED%95%98%EB%A9%B0 첫-글-블로그를-시작하며
```

`params.slug`는 `%EC%B2%AB...` 그대로였고, 풀지 않으면 글을 찾지 못해 404가 났습니다. `decodeSlug`를 넣은 뒤에는 200입니다.

### 독자가 칠 명령과 출력

```bash
git checkout ch01
npm ci
npm test
```

```text
✔ 제목, 목록, 문단을 HTML로 바꾼다
✔ 본문의 HTML 태그는 글자로 남는다
✔ http(s) 링크만 a 태그가 된다
✔ 코드 블록 안은 꾸밈을 바꾸지 않는다
✔ 한국어 슬러그를 풀고, 잘못된 표기는 그대로 둔다
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

```bash
npm run build
```

```text
▲ Next.js 16.5.0 (Turbopack)
✓ Compiled successfully
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /blog
└ ƒ /blog/[slug]
```

`npm run start` 후 확인한 응답(실제 실행, `npm run dev`도 같음):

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
| `supabase/seed.sql` | 공개 글 1편, 초안 1편 |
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
- `src/lib/supabase.ts:5-10`: 화면은 anon 키만 씀. 서비스 롤 키를 화면에 두지 않는 이유(주석 2-3행).
- `src/lib/posts.ts:39-40`: DB 설정이 없으면 샘플 글로 돌아감(DB를 만들기 전에도 화면이 열림).
- `src/lib/posts.ts:46`: RLS가 있어도 코드에서 한 번 더 `status`를 거는 이유.
- `scripts/lib/db.mjs:6-11`: 서비스 롤 클라이언트는 scripts에만.
- `src/app/blog/page.tsx:5`: `force-dynamic`. 빌드할 때 DB를 읽지 않고, 새 글이 바로 보임.

### 독자가 칠 명령과 출력

로컬 Supabase(Docker 필요)로 확인했습니다. 클라우드 프로젝트라면 `001_posts.sql`과 `seed.sql`을 SQL Editor에 차례로 붙여 실행합니다.

```bash
npx supabase start          # 처음에는 이미지를 받느라 몇 분 걸림
npx supabase status         # API URL, anon key, service_role key 확인 → .env.local
npm run check-db
```

`npx supabase start` 출력 중 마이그레이션 부분(로컬 DB, 실제 실행):

```text
Applying migration 001_posts.sql...
Seeding data from supabase/seed.sql...
```

`npm run check-db` (로컬 DB, 실제 실행):

```text
서비스 롤: 2편 (초안 포함)
anon     : 1편 (화면에 보이는 글)
RLS 확인: anon에게는 published 글만 보입니다.
```

`npm run build && npm run start` 후 (로컬 DB, 실제 실행):

```text
/blog 목록: 글 창고를 파일에서 데이터베이스로 옮겼습니다   (초안은 목록에 없음)
/blog/글-창고를-옮겼습니다          200
/blog/아직-공개하지-않은-초안        404
```

빌드 출력에서 DB를 읽는 화면이 `ƒ (Dynamic)`으로 바뀝니다.

```text
Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /blog
└ ƒ /blog/[slug]
```

### 참고: 로컬 Supabase를 가볍게 띄우기

저장소를 만들 때는 필요 없는 서비스를 빼고 띄웠습니다. 키를 `status`로 보려면 인증 서비스(gotrue)는 켜 두어야 했습니다(뺐더니 `status`에 키가 나오지 않음).

```bash
npx supabase start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```
