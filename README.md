# solo-blog-starter

매일 공개 피드에서 개발 소식을 모아, AI로 글 한 편을 쓰고, 코드로 점검해 저장하는 작은 블로그입니다.
책 「[혼자 운영되는 블로그](https://ksangki.github.io/solo-blog/)」의 「만들기」를 따라 장마다 하나씩 만들어 갑니다. 책의 웹판과 EPUB은 `gh-pages` 브랜치에 있고 CC BY-NC-SA 4.0입니다.

## 장별 태그

각 장이 끝난 시점의 코드에 태그를 붙여 두었습니다. 읽고 있는 장의 태그로 옮겨 가면 그 장의 완성 코드를 볼 수 있습니다.

```bash
git checkout ch01   # 1장이 끝난 코드
git checkout main   # 마지막 코드
```

| 태그 | 장 | 만드는 것 |
|------|----|-----------|
| ch01 | 1장 뼈대 | Next.js 앱, 블로그 목록과 글 화면, 샘플 글 2편 |
| ch02 | 2장 글 창고 | Supabase `posts` 표와 읽기 권한(RLS) |
| ch03 | 3장 수집 | RSS 피드를 모아 `trends` 표에 넣는 스크립트 |
| ch04 | 4장 첫 글 | 후보를 골라 Gemini로 글을 쓰는 스크립트 |
| ch05 | 5장 매일 자동 | GitHub Actions로 매일 실행 |
| ch06 | 6장 문체 점검 | 금칙 표현 검사와 한 번 다시 쓰기 |
| ch07 | 7장 고장 대비 | 모델 폴백, 재시도, 지어낸 주소·옵션 검사 |
| ch08 | 8장 트렌드 기록 | 임베딩으로 주별 주제 묶기, `/trends` 화면 |
| ch09 | 9장 운영 | 비용·약관, 키 관리, 고장 났을 때 보는 곳 |
| ch10 | 10장 책 | 한 달의 트렌드 기록을 저술 하네스에 넘기고 점검·공개, `/books` 화면 |

장별로 바뀐 파일과 실행 결과는 [docs/chapters.md](docs/chapters.md)에, 매일 돌기 시작한 뒤의 운영(비용, 키 관리, 고장 났을 때 보는 곳)은 [docs/operations.md](docs/operations.md)에 있습니다.

## 시작하기

Node.js 22.18 이상이 필요합니다.

```bash
npm ci
npm run dev      # http://localhost:3000
npm test         # 테스트
npm run build    # 배포용 빌드
```

## 데이터베이스 준비 (2장부터)

둘 중 하나를 고릅니다.

- **클라우드**: Supabase 프로젝트를 만들고, SQL Editor에서 `supabase/migrations/` 의 파일을 번호 순서대로 실행합니다(예시 글을 넣으려면 `supabase/seed.sql`도). 프로젝트 설정의 API 화면에서 주소와 키를 복사합니다.
- **로컬**(Docker 필요): `npx supabase start` 한 번이면 마이그레이션과 예시 글까지 들어갑니다. `npx supabase status`로 주소와 키를 봅니다.

`.env.example`을 `.env.local`로 복사해 값을 채우고, `npm run check-db`로 확인합니다. 환경 변수가 없으면 화면은 `content/posts`의 샘플 글을 보여 줍니다.

## 바로 공개할지, 보고 공개할지 (4장부터)

`PUBLISH_MODE`로 고릅니다. 비워 두면 `published`(쓰자마자 공개)입니다. AI가 쓴 글을 사람이 읽기 전에 내보내는 것이 불안하면 `draft`로 두세요. 글은 초안으로 저장되어 화면에 나오지 않고, 읽어 본 뒤 직접 공개합니다.

```bash
npm run publish                  # 초안 목록
npm run publish -- <슬러그>      # 그 글 공개
```

Supabase 화면의 Table Editor에서 `posts`의 `status`를 `published`로 바꿔도 됩니다(`published_at`도 채움).

## 연습 모드

키 없이도 끝까지 돌려 볼 수 있습니다.

```bash
MOCK_AI=1 node scripts/collect.mjs --dry-run   # 인터넷 대신 fixtures/rss 를 읽음
MOCK_AI=1 node scripts/write.mjs --dry-run     # Gemini 대신 fixtures/ai 의 고정 응답
```

`MOCK_AI=1`은 피드와 AI를 고정 파일로 바꾸고, `--dry-run`은 DB에 쓰지 않습니다. DB 설정이 있으면 `--dry-run` 없이 로컬 DB에 저장해 볼 수 있습니다.

## 매일 자동 실행 (5장부터)

`.github/workflows/daily.yml`이 매일 07:40(한국 시간)에 수집과 작성을 돌립니다. 저장소 Settings → Secrets and variables → Actions에 다음을 넣습니다.

| 이름 | 종류 | 내용 |
|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Secret | Supabase 주소 |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | 서비스 롤 키 |
| `GEMINI_API_KEY` | Secret | Gemini API 키 |
| `GEMINI_MODEL`, `GEMINI_LIGHT_MODEL` | Variable(선택) | 모델 이름을 바꿀 때만 |
| `PUBLISH_MODE` | Variable(선택) | `draft`로 두면 초안으로 저장 |

예약 실행은 몇십 분에서 몇 시간까지 늦게 시작할 수 있고, 공개 저장소에 60일 동안 활동이 없으면 예약이 꺼집니다. Actions 탭에서 수동 실행(dry_run 선택 가능)도 할 수 있습니다.

## 트렌드 기록 (8장부터)

`npm run trends`가 이번 주에 모은 글을 임베딩으로 비슷한 것끼리 묶어 `trend_topics`에 남깁니다. `/trends`에서 주를 골라 보고, 마크다운으로 내려받을 수 있습니다. 연습 모드에서는 가짜 임베딩을 씁니다.

```bash
MOCK_AI=1 node scripts/trends.mjs --dry-run
node scripts/trends.mjs --week 2026-11-30   # 그 날짜가 든 주
```

## 트렌드 기록으로 책 쓰기 (10장부터)

한 달의 기록을 모아 책 한 권을 씁니다. 이 저장소는 재료를 만들고, 어느 달의 책이 어디까지 왔는지 적고, 다 쓴 책을 점검합니다. 글은 내 컴퓨터에서 도는 저술 하네스 [book-writer](https://github.com/ksangki/book-writer)(MIT, [원작](https://github.com/tobyilee/book-writer))가 씁니다.

```bash
npm run book -- request 2026-11                             # 책 쓰기 요청(달을 비우면 지난달)
npm run book -- start 2026-11                               # books/2026-11/ 에 재료를 만들고 다음에 할 말을 알려 줌
npm run book -- check 2026-11 ../book-writer/trend-2026-11  # 다 쓴 책 점검
npm run book -- publish 2026-11 https://...                 # 읽어 본 뒤 /books 에 올림
npm run book -- list                                        # 달마다 어디까지 왔는지
```

`.github/workflows/monthly.yml`이 매달 8일 아침(한국 시간)에 지난달 책을 요청해 둡니다. 쓰기와 공개는 저절로 하지 않습니다. 하네스는 Claude Code에서 돌고, Claude Code는 무료 계정으로 쓸 수 없습니다. 이 기능만 무료 등급 밖입니다.

연습은 DB도 하네스도 없이 할 수 있습니다.

```bash
SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- request 2026-11 --dry-run
SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- start 2026-11 --dry-run
SKIP_ENV_FILE=1 MOCK_AI=1 npm run book -- check 2026-11 fixtures/books/sample --dry-run
```

## 비용과 약관

9장까지는 무료 등급만으로 따라 할 수 있게 만들었습니다. 10장의 책 쓰기에는 Claude Code를 쓸 수 있는 유료 계정이 필요합니다. 무료 등급에도 조건이 있습니다.

- **Gemini API 무료 등급**: 입력과 출력이 사람의 검토와 제품 개선에 쓰일 수 있습니다. 개인정보, 비밀번호, 회사 내부 자료를 넣지 마세요.
- **Vercel Hobby**: 개인적이고 상업적이지 않은 용도로만 쓸 수 있습니다.
- **Supabase Free**: 일정 기간 쓰지 않으면 프로젝트가 일시 중지될 수 있습니다.
- **GitHub Actions**: 공개 저장소는 무료입니다. 비공개 저장소는 월 사용 시간 한도가 있습니다.

조건은 바뀔 수 있으니, 시작하기 전에 각 서비스의 최신 약관을 직접 확인하세요. 자세한 내용은 [docs/operations.md](docs/operations.md)에 있습니다.

## 라이선스

MIT
