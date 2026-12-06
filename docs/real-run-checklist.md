# 실제 계정으로 확인할 것

이 저장소를 만들 때는 실제 Gemini, Supabase 클라우드, Vercel, GitHub Actions에 연결하지 않았습니다. 연습 모드(`MOCK_AI=1`)와 로컬 Supabase(Docker)로만 확인했습니다. 책을 내기 전에 저자 계정으로 아래를 한 번씩 확인합니다. 확인한 날짜와 결과를 칸에 적어 두면 책 본문의 출력 예시를 실제 값으로 바꿀 때 씁니다.

## 저장소를 만들 때 확인한 것과 못 한 것

| 항목 | 확인 방법 | 결과 |
|------|-----------|------|
| 태그마다 `npm ci && npm run build && npm test` | 태그를 하나씩 체크아웃해 실행 | 확인함 |
| 마이그레이션 적용 | 로컬 Supabase(`npx supabase start`) | 확인함 |
| collect → write 저장 | 로컬 DB + 연습 모드 | 확인함 |
| 실제 공개 피드 읽기 | `node scripts/collect.mjs --dry-run`(DB 없이) | 확인함(2026-12-06, 피드마다 20건) |
| 실제 Gemini 호출 | 하지 않음 | 아래 2번 |
| Supabase 클라우드 | 하지 않음 | 아래 1번 |
| Vercel 배포 | 하지 않음 | 아래 3번 |
| GitHub Actions 실행 | 하지 않음(YAML 구조만 확인) | 아래 4번 |

## 1. Supabase 클라우드 (2장)

- [ ] 새 프로젝트를 만들고 SQL Editor에서 `supabase/migrations/001_posts.sql`을 실행한다.
- [ ] `seed.sql`을 실행하고, 프로젝트 설정의 API 화면에서 URL, anon(또는 publishable) 키, service_role(또는 secret) 키 이름이 책과 같은지 본다. 화면 이름이 바뀌었으면 책과 `.env.example` 설명을 고친다.
- [ ] `.env.local`을 채우고 `npm run check-db`가 `서비스 롤: 2편`, `anon: 1편`을 출력하는지 본다.
- [ ] 새 프로젝트에서 anon 역할이 표를 읽을 권한(GRANT)이 기본으로 있는지 본다. 로컬에서는 따로 GRANT 없이 읽혔다. 클라우드에서 `permission denied`가 나면 마이그레이션에 GRANT를 넣어야 한다.

## 2. Gemini (4장)

- [ ] Google AI Studio에서 키를 만들고 `.env.local`의 `GEMINI_API_KEY`에 넣는다.
- [ ] `MOCK_AI` 없이 `node scripts/write.mjs --dry-run`을 돌려, 고르기 답이 `PICK:`/`THESIS:` 형식으로 오는지, 쓰기 답이 `===TITLE===` 구분선을 지키는지 본다.
- [ ] 기본 모델 이름(`gemini-3.8-flash`, `gemini-3.5-flash-lite`)이 무료 등급에서 여전히 쓸 수 있는지 본다. 바뀌었으면 `scripts/lib/ai.mjs`의 기본값과 책을 고친다.
- [ ] 무료 등급의 분당 요청 수와 하루 요청 수를 확인해 책의 숫자를 고친다.

## 3. Vercel (2장 이후 배포)

- [ ] 저장소를 Vercel에 연결하고 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`만 넣는다(서비스 롤 키는 넣지 않는다).
- [ ] 배포된 `/blog`와 한국어 슬러그 글이 열리는지 본다.

## 4. GitHub Actions (5장)

- [ ] 저장소 Settings → Secrets and variables → Actions에 `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`를 넣는다.
- [ ] Actions 탭에서 daily를 수동 실행(dry_run 켬)하고, 실행 화면 요약에 `### 수집`, `### 작성`이 보이는지 본다.
- [ ] dry_run을 끄고 한 번 더 실행해 글이 저장되는지 본다.
- [ ] 다음 날 예약 실행이 몇 시에 시작했는지 기록한다(설정은 07:40 KST).
