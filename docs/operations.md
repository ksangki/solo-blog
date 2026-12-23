# 운영 안내

블로그가 매일 혼자 돌기 시작한 뒤에 필요한 것들입니다. 9장과 10장에서 다룹니다.

## 비용

매일 도는 일은 모두 무료 등급으로 돌릴 수 있게 만들었습니다. 매달 책을 쓰는 일(10장)만 유료 계정이 필요합니다. 무료 등급의 한도와 조건은 바뀌니, 숫자는 각 서비스의 최신 안내를 직접 확인하세요.

| 서비스 | 쓰는 곳 | 무료로 쓰려면 지킬 것 |
|--------|---------|----------------------|
| GitHub Actions | 매일 수집·작성·트렌드 기록 | 공개 저장소는 무료. 비공개 저장소는 월 사용 시간 한도가 있으니 `timeout-minutes`를 꼭 둡니다 |
| Gemini API | 고르기, 글쓰기, 다시 쓰기, 임베딩 | 하루 글 한 편이면 호출은 2~3번(고르기, 쓰기, 필요하면 다시 쓰기. 재시도와 폴백은 더해짐), 임베딩은 수집한 글 수만큼. 분당·하루 한도를 넘으면 429가 옵니다(7장의 폴백과 재시도) |
| Supabase | 글, 수집한 소식, 트렌드 기록 | 일정 기간 쓰지 않으면 프로젝트가 일시 중지될 수 있습니다. 매일 실행이 돌면 계속 쓰는 셈입니다 |
| Vercel | 화면 | Hobby 요금제는 개인적이고 상업적이지 않은 용도만 |
| Claude Code | 책 쓰기(10장, 안 써도 됨) | 무료 claude.ai 계정으로는 쓸 수 없습니다(2026-12-23 확인). 책 한 권은 긴 작업이라 사용량이 큽니다. 처음에는 짧은 책으로 재 보세요 |

## 약관에서 꼭 볼 것

- **Gemini API 무료 등급**: 보내는 입력과 받은 출력이 사람의 검토와 제품 개선에 쓰일 수 있습니다. 이 블로그는 공개 피드의 글만 보내도록 만들었습니다. 개인정보, 비밀번호, 회사 내부 자료를 프롬프트에 넣지 마세요. 피드 목록(`config/feeds.json`)에 비공개 피드를 넣지 않는 것도 같은 이유입니다.
- **Vercel Hobby**: Vercel 약관은 Hobby를 개인·비상업 용도로 한정하지만(§4, 2026-10-19 판) 상업적 이용을 정의하지 않습니다. 광고나 유료 서비스를 붙이려면 유료 플랜을 검토하세요.
- **피드 원문**: 원문을 그대로 옮기지 않고, 발췌를 재료로 새로 쓰고 원문 링크를 답니다. 피드마다 이용 조건이 다를 수 있으니 피드를 추가할 때 확인합니다.

## 바로 공개할지, 사람이 보고 공개할지

기본(`PUBLISH_MODE` 비움 = `published`)은 AI가 쓴 글을 사람 확인 없이 바로 공개합니다. 문체 점검(6장)과 근거 검사(7장)가 걸러 주지만, 사실 오류까지 잡지는 못합니다. 이름이 걸린 블로그라면 `PUBLISH_MODE=draft`(GitHub Variables)로 두고 아침에 읽어 본 뒤 공개하는 편이 안전합니다. 손이 하루 몇 분 더 들고, 그만큼 잘못된 글이 나갈 위험이 줄어듭니다.

## 키 관리

| 키 | 어디에 두나 | 두면 안 되는 곳 |
|----|-------------|----------------|
| `GEMINI_API_KEY` | `.env.local`, GitHub Secrets | Vercel 환경 변수(화면은 AI를 부르지 않음), 코드, 커밋 |
| `SUPABASE_SERVICE_ROLE_KEY` | `.env.local`, GitHub Secrets | Vercel 환경 변수, `NEXT_PUBLIC_`으로 시작하는 이름, 코드 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local`, Vercel 환경 변수 | 공개돼도 되는 키입니다. RLS가 지켜 줍니다 |

- 서비스 롤 키는 RLS를 거치지 않습니다. 새면 누구나 모든 표를 쓰고 지울 수 있습니다.
- `NEXT_PUBLIC_`으로 시작하는 환경 변수는 브라우저로 내려가는 코드에 들어갑니다. 비밀 키에 이 이름을 붙이지 않습니다.
- Gemini API 키는 하나만 씁니다. 키를 여러 개 만들어 돌려 가며 무료 한도를 늘리지 않습니다(약관 위반이 될 수 있습니다). 한도에 걸리면 기다렸다 다시 하고, 그래도 안 되면 그날은 멈추고 다음 실행에서 이어 갑니다(임베딩은 만든 만큼 저장되어 다음 실행이 나머지만 만듭니다).
- 키가 샜다고 의심되면: 먼저 그 서비스 화면에서 키를 새로 만들고(옛 키는 폐기), `.env.local`과 GitHub Secrets를 바꾸고, 그다음에 원인을 찾습니다.
- 커밋하기 전에 `git status`로 `.env.local`이 목록에 없는지 봅니다(`.gitignore`에 들어 있습니다).

## 고장 났을 때 보는 곳

증상에서 시작해 위에서 아래로 봅니다.

| 증상 | 먼저 볼 곳 | 흔한 원인 |
|------|-----------|-----------|
| 오늘 글이 없다 | GitHub Actions → daily 실행 → 실행 요약(`### 수집`, `### 작성`) | 예약 실행이 늦게 시작함(몇 시간 늦기도 함), 발췌 있는 후보가 2건 미만이라 쉼, 모든 모델이 실패 |
| daily가 아예 안 돌았다 | Actions 탭의 실행 목록 | 공개 저장소에 60일 동안 활동이 없어 예약이 꺼짐. Actions 탭에서 워크플로를 다시 켬 |
| 작성 단계가 빨간색 | 그 단계의 로그 끝부분 | `GEMINI_API_KEY` 없음/틀림(401, 바로 멈춤), `저장 실패: duplicate key`(같은 날 같은 제목) |
| 글이 `draft`로 저장됐다 | 실행 요약의 "상태" 줄, `posts.style.ungroundedFinal` | 원문에 없는 주소·옵션이 다시 쓴 뒤에도 남음(7장). 확인하고 고친 뒤 공개 |
| 화면이 500 | Vercel → 프로젝트 → Logs | Vercel 환경 변수 빠짐, Supabase 프로젝트 일시 중지 |
| 화면에 글이 안 보인다 | Supabase → Table Editor → `posts` | `status`가 `draft`, RLS 정책을 지웠음 |
| 트렌드 기록이 비었다 | 실행 요약 `### 트렌드 기록` | 그 주 글이 2건 미만, 임베딩 한도 초과(429). 한도면 다음 실행이 남은 임베딩만 이어서 만듭니다 |
| 이달의 책 요청이 없다 | Actions → monthly-book 실행 | 그 달의 트렌드 기록이 없음, 예약이 꺼짐. `npm run book -- request 2026-11`로 직접 요청해도 됩니다 |
| 책이 `writing`에서 멈췄다 | 하네스를 돌린 컴퓨터 | 컴퓨터가 꺼졌거나 대화가 끊김. 하네스 폴더에서 이어서 쓰게 하고, 처음부터 다시 하려면 아래 SQL로 `queued`로 돌립니다 |
| 책이 `failed`다 | `npm run book -- check`의 `×` 줄 | 확인 못 한 사실 표시, 빠진 그림, 인수 판정 BLOCK. 고친 뒤 check를 다시 돌립니다 |

로컬에서 같은 단계를 다시 돌려 보는 것이 가장 빠릅니다. `--dry-run`을 붙이면 DB에 쓰지 않습니다.

```bash
node scripts/collect.mjs --dry-run
node scripts/write.mjs --dry-run
node scripts/trends.mjs --dry-run
```

## 자주 하는 손일

초안을 확인하고 공개하기:

```bash
npm run publish                  # 초안 목록
npm run publish -- <슬러그>      # 공개(공개 시각은 지금)
```

Supabase 화면에서 하려면 Table Editor → `posts`에서 `status`를 `published`로 바꾸고 `published_at`을 채웁니다. SQL Editor라면:

```sql
-- 고친 뒤 공개
update posts set status = 'published', published_at = now() where slug = '슬러그';
-- 내리기
update posts set status = 'draft' where slug = '슬러그';
```

트렌드 기록 다시 만들기: `node scripts/trends.mjs --week 2026-11-30`(그 주 기록을 지우고 새로 만듭니다).

이달의 책(10장): 처음부터 다시 쓰기, 공개한 책 내리기, 주소 고치기는 SQL Editor에서 합니다.

```sql
update books set status = 'queued', updated_at = now() where month = '2026-11' and status = 'writing';  -- 다시 쓰기
update books set status = 'review', updated_at = now() where month = '2026-11';                          -- /books 에서 내리기
update books set url = 'https://새-주소', updated_at = now() where month = '2026-11';                    -- 주소 고치기
```

금칙 표현 늘리기: 자주 보이는 표현을 `scripts/lib/style.mjs`의 `BANNED_PHRASES`에 넣고 `npm test`.

## 체크리스트

매주 한 번:

- [ ] Actions 실행 목록에 빨간색이 없는지
- [ ] 이번 주 글 중 `draft`로 남은 것이 없는지(`select slug from posts where status = 'draft'`)
- [ ] 글을 두세 편 직접 읽고, 반복되는 표현을 금칙 목록에 추가
- [ ] `/trends`에서 이번 주 주제가 그럴듯한지

매달 한 번:

- [ ] 이달의 책을 쓸지 정하고, `review`로 기다리는 책이 있으면 끝까지 읽기(`npm run book -- list`)
- [ ] Gemini 모델 이름이 바뀌거나 종료 예고가 없는지(바뀌면 Variables의 `GEMINI_MODEL`만 고치면 됨)
- [ ] `npm audit`로 의존성 보안 알림을 보고, Next.js 등은 같은 큰 버전 안에서 패치 버전을 올린 뒤 `npm run build && npm test`
- [ ] 각 서비스의 무료 등급 한도와 약관이 바뀌지 않았는지
