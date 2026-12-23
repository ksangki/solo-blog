# 실제 계정으로 확인할 것

이 저장소를 만들 때는 실제 Gemini, Supabase 클라우드, Vercel, GitHub Actions에 연결하지 않았습니다. 연습 모드(`MOCK_AI=1`)와 로컬 Supabase(Docker)로만 확인했습니다. 책을 내기 전에 저자 계정으로 아래를 한 번씩 확인합니다. 확인한 날짜와 결과를 칸에 적어 두면 책 본문의 출력 예시를 실제 값으로 바꿀 때 씁니다.

## 저장소를 만들 때 확인한 것과 못 한 것

| 항목 | 확인 방법 | 결과 |
|------|-----------|------|
| 태그마다 `npm ci && npm run build && npm test`, `npm audit` | 태그를 하나씩 체크아웃해 실행 | 확인함(audit 0건, Next.js 16.5.0) |
| 마이그레이션 적용 | 로컬 Supabase(`npx supabase start`) | 확인함 |
| collect → write → trends 저장, 초안 공개 | 로컬 DB + 연습 모드, 태그마다 | 확인함 |
| 실제 공개 피드 읽기 | `node scripts/collect.mjs --dry-run`(DB 없이) | 확인함(2026-12-06, 피드마다 20건) |
| 실제 Gemini 호출(글쓰기, 임베딩) | 하지 않음(가짜 fetch 테스트만) | 아래 2번, 5번 |
| Supabase 클라우드 | 하지 않음 | 아래 1번 |
| Vercel 배포 | 하지 않음 | 아래 3번 |
| GitHub Actions 실행 | 하지 않음(YAML 구조만 확인) | 아래 4번 |
| 책 요청 → 재료 → 점검 → 공개 | 로컬 DB + 연습용 책 | 확인함(2026-12-23) |
| 하네스로 쓴 진짜 책의 점검 | 같은 하네스로 쓴 책 8권에 `check --dry-run` | 확인함(2026-12-23, 모두 통과) |
| 이 저장소의 기록으로 하네스가 책 쓰기 | 하지 않음 | 아래 7번 |

## 1. Supabase 클라우드 (2장)

- [ ] 새 프로젝트를 만들고 SQL Editor에서 `supabase/migrations/001_posts.sql`을 실행한다.
- [ ] `seed.sql`을 실행하고, 프로젝트 설정의 API 화면에서 URL, anon(또는 publishable) 키, service_role(또는 secret) 키 이름이 책과 같은지 본다. 화면 이름이 바뀌었으면 책과 `.env.example` 설명을 고친다.
- [ ] `.env.local`을 채우고 `npm run check-db`가 `서비스 롤: 2편`, `anon: 1편`을 출력하는지 본다.
- [ ] 새 프로젝트에서 anon 역할이 표를 읽을 권한(GRANT)이 기본으로 있는지 본다. 로컬에서는 따로 GRANT 없이 읽혔다. 클라우드에서 `permission denied`가 나면 마이그레이션에 GRANT를 넣어야 한다.

## 2. Gemini (4장)

- [ ] Google AI Studio에서 키를 만들고 `.env.local`의 `GEMINI_API_KEY`에 넣는다.
- [ ] `MOCK_AI` 없이 `node scripts/write.mjs --dry-run`을 돌려, 고르기 답이 `PICK:`/`THESIS:` 형식으로 오는지, 쓰기 답이 `===TITLE===` 구분선을 지키는지 본다.
- [ ] 기본 모델 이름(글쓰기 `gemini-3.8-flash`, 폴백 `gemini-3.6-flash,gemini-3.5-flash-lite`, 고르기 `gemini-3.5-flash-lite`)이 무료 등급에서 여전히 쓸 수 있는지 본다. 폴백 기본값은 2026-12-05 가격 페이지에서 무료로 확인한 모델이다. 글쓰기 기본값 `gemini-3.8-flash`도 무료 목록에 있는지 확인한다. 바뀌었으면 `scripts/lib/ai.mjs`의 기본값과 책을 고친다.
- [ ] 무료 등급의 분당 요청 수와 하루 요청 수를 확인해 책의 숫자를 고친다.

## 3. Vercel (2장 이후 배포)

- [ ] 저장소를 Vercel에 연결하고 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`만 넣는다(서비스 롤 키는 넣지 않는다).
- [ ] 배포된 `/blog`와 한국어 슬러그 글이 열리는지 본다.

## 4. GitHub Actions (5장)

- [ ] 저장소 Settings → Secrets and variables → Actions에 `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`를 넣는다.
- [ ] Actions 탭에서 daily를 수동 실행(dry_run 켬)하고, 실행 화면 요약에 `### 수집`, `### 작성`이 보이는지 본다.
- [ ] dry_run을 끄고 한 번 더 실행해 글이 저장되는지 본다.
- [ ] Variables에 `PUBLISH_MODE=draft`를 넣고 실행해 글이 초안으로 저장되는지(화면에 안 보이는지), 로컬에서 `npm run publish -- <슬러그>`로 클라우드 DB의 글이 공개되는지 본다.
- [ ] 다음 날 예약 실행이 몇 시에 시작했는지 기록한다(설정은 07:40 KST).

## 5. 임베딩과 트렌드 기록 (8장)

- [ ] 클라우드 DB에서 `004_trend_topics.sql`을 실행한다. `create extension if not exists vector;`가 권한 문제 없이 되는지, Supabase 보안 점검(Advisors)이 "public 스키마의 확장"을 경고하는지 본다. 경고가 나오면 책에 이유와 선택지를 적는다(`with schema extensions`).
- [ ] `MOCK_AI` 없이 `node scripts/trends.mjs --dry-run`을 돌려 `gemini-embedding-001`이 `dimensions: 1536`을 받아 1536개짜리 벡터를 돌려주는지 본다(다르면 "임베딩 차원이 1536이 아닙니다" 오류).
- [ ] 실제 임베딩으로 한 주를 묶어 보고 기준 0.66이 맞는지 본다. 묶음이 너무 크거나(관계없는 글이 섞임) 하나도 안 생기면 `TREND_SIMILARITY`를 조정하고 책의 숫자를 고친다. 연습 모드의 유사도는 가짜라 참고가 되지 않는다.
- [ ] 하루 한도에 걸렸을 때(429가 계속될 때) 그날 실행이 경고를 남기고 끝나는지, 다음 날 실행이 남은 임베딩만 이어서 만드는지 본다. 키는 하나만 쓴다.
- [ ] 무료 등급 임베딩 한도(분당, 하루)를 확인해 `EMBED_PER_MINUTE` 기본값(90)과 책의 숫자를 맞춘다.

## 6. 버전과 보안 알림 (9장)

- [ ] `npm audit`를 다시 돌린다. 2026-12-06에 Next.js 16.2.x의 critical·high 알림 때문에 16.5.0으로 올렸고, 그 뒤 모든 태그에서 0건이었다. 책을 낼 때 새 알림이 있으면 같은 큰 버전 안에서 패치 버전을 올리고 모든 태그를 다시 검증한다.
- [ ] Node 22 LTS에서 `npm ci && npm run build && npm test`를 한 번 돌린다(저장소를 만든 환경은 Node 26.13).

## 7. 트렌드 기록으로 책 쓰기 (10장)

- [ ] 클라우드 DB에서 `005_books.sql`을 실행한다.
- [ ] Actions 탭에서 monthly-book을 수동 실행(dry_run 켬)하고, 요약에 `### 이달의 책`이 보이는지 본다.
- [ ] 실제로 쌓인 한 달 기록으로 `request` → `start` → 하네스 → `check` → 읽기 → `publish`를 한 번 끝까지 해 보고, 걸린 시간과 사용량을 적는다.
- [ ] 배포된 `/books`에 공개한 책만 보이는지 본다.
