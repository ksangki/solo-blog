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
