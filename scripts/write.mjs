// 4장: 최근 24시간 후보로 글 한 편을 써서 posts 표에 넣습니다.
//   node scripts/write.mjs            Gemini로 쓰고 DB에 저장
//   node scripts/write.mjs --dry-run  DB에 쓰지 않고 결과만 출력
//   MOCK_AI=1 이면 연습 모드: fixtures/ai 의 고정 응답을 씁니다.
import { chat, MODELS } from './lib/ai.mjs';
import { getServiceDb } from './lib/db.mjs';
import { fetchAllFeeds } from './lib/feeds.mjs';
import { makeSlug, parsePick, parsePost, publishMode } from './lib/post.mjs';
import { writeSummary } from './lib/summary.mjs';
import { buildPickPrompt, buildRewritePrompt, buildWritePrompt, PICK_SYSTEM, WRITE_SYSTEM } from './lib/prompts.mjs';
import { buildFixInstruction, checkStyle, describeProblems, problemCount } from './lib/style.mjs';
import { buildGroundingInstruction, findUngrounded } from './lib/grounding.mjs';

const dryRun = process.argv.includes('--dry-run');
// draft로 두면 글이 화면에 나가지 않고, npm run publish -- <슬러그> 로 직접 공개합니다.
const mode = publishMode(process.env.PUBLISH_MODE);
const DAY_MS = 24 * 3600 * 1000;

const db = getServiceDb();
if (!db && !dryRun) {
  console.error('DB 설정이 없습니다. .env.local 을 채우거나 --dry-run 으로 실행하세요.');
  process.exit(1);
}

// 1. 후보 읽기: 최근 24시간에 모은 글. DB가 없으면(연습) 피드를 바로 읽습니다.
let candidates;
if (db) {
  const { data, error } = await db
    .from('trends')
    .select('source, title, url, excerpt, has_excerpt')
    .gte('collected_at', new Date(Date.now() - DAY_MS).toISOString())
    .order('collected_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(60);
  if (error) throw new Error(`후보 읽기 실패: ${error.message}`);
  candidates = data;
} else {
  candidates = (await fetchAllFeeds({ useFixtures: process.env.MOCK_AI === '1' })).trends;
}

// 2. 발췌가 있는 글만 씁니다. 제목만 있는 글을 주면 AI가 내용을 지어냅니다.
const usable = candidates.filter((c) => c.has_excerpt).slice(0, 12);
console.log(`[작성] 후보 ${candidates.length}건 중 발췌 있는 글 ${usable.length}건`);
if (usable.length < 2) {
  console.log('[작성] 쓸 만한 후보가 2건 미만이라 오늘은 쉽니다.');
  writeSummary(['### 작성', `- 쉼: 발췌 있는 후보 ${usable.length}건`]);
  process.exit(0);
}

// 3. 최근 7일 동안 쓴 글 제목. 같은 주제를 다시 쓰지 않게 프롬프트에 넣습니다.
let recentTitles = [];
if (db) {
  const { data, error } = await db
    .from('posts')
    .select('title')
    .gte('published_at', new Date(Date.now() - 7 * DAY_MS).toISOString());
  if (error) throw new Error(`최근 글 읽기 실패: ${error.message}`);
  recentTitles = data.map((row) => row.title);
}
console.log(`[작성] 최근 7일 글 ${recentTitles.length}편과 겹치지 않게 씁니다`);

// 4. 고르기: 가벼운 모델에게 서로 이어지는 2~3건을 고르게 합니다. 실패하면 글쓰기 모델로 한 번 더.
const pickAnswer = await chat({
  task: 'pick',
  model: MODELS.light,
  fallbacks: [MODELS.write],
  system: PICK_SYSTEM,
  user: buildPickPrompt(usable, recentTitles),
});
let { picks, thesis } = parsePick(pickAnswer, usable.length);
if (picks.length < 2) {
  console.warn(`[작성] 고르기 답을 읽지 못해 앞의 두 건을 씁니다. 답: ${pickAnswer.slice(0, 200)}`);
  picks = [0, 1];
}
const picked = picks.map((i) => usable[i]);
console.log(`[작성] 고른 글: ${picked.map((c) => c.title).join(' / ')}`);
console.log(`[작성] 주장: ${thesis}`);

// 5. 쓰기: 고른 글의 발췌만 재료로 줍니다. 모델이 과부하면 폴백 모델로 넘어갑니다(7장).
const writePrompt = buildWritePrompt(picked, thesis, recentTitles);
const writeAnswer = await chat({
  task: 'write',
  model: MODELS.write,
  fallbacks: MODELS.fallbacks,
  system: WRITE_SYSTEM,
  user: writePrompt,
});
let post = parsePost(writeAnswer);

// 6. 점검: 문체(6장)와 코드의 근거(7장). 하나라도 걸리면 교정 지시를 붙여 딱 한 번 다시 씁니다.
const sourceText = picked.map((c) => `${c.title}\n${c.url}\n${c.excerpt}`).join('\n');
function review(draft) {
  const style = checkStyle(draft.content);
  const ungrounded = findUngrounded(draft.content, sourceText);
  return { style, ungrounded, ok: style.ok && ungrounded.length === 0, score: problemCount(style) + ungrounded.length };
}
function describeReview(result) {
  const parts = [];
  if (!result.style.ok) parts.push(describeProblems(result.style.problems));
  if (result.ungrounded.length > 0) parts.push(`원문에 없는 코드 ${result.ungrounded.length}`);
  return parts.join(', ');
}

let result = review(post);
const first = result;
let rewritten = false;
if (result.ok) {
  console.log('[점검] 기준 통과');
} else {
  console.log(`[점검] 기준 초과: ${describeReview(result)}. 교정 지시를 붙여 한 번 다시 씁니다.`);
  for (const issue of result.ungrounded) console.log(`  원문에 없음: ${issue.value}  (${issue.line})`);
  const fix = [buildFixInstruction(result.style.problems), buildGroundingInstruction(result.ungrounded)].filter(Boolean).join('\n\n');
  try {
    const rewriteAnswer = await chat({
      task: 'rewrite',
      model: MODELS.write,
      fallbacks: MODELS.fallbacks,
      system: WRITE_SYSTEM,
      user: buildRewritePrompt(writePrompt, post, fix),
    });
    const second = parsePost(rewriteAnswer);
    const secondResult = review(second);
    console.log(`[점검] 다시 쓴 글: ${secondResult.ok ? '기준 통과' : describeReview(secondResult)}`);
    // 다시 쓴 글이 더 나쁘면 처음 글을 씁니다. 다시 쓰기가 늘 낫지는 않습니다.
    if (secondResult.score <= result.score) {
      post = second;
      result = secondResult;
      rewritten = true;
    }
  } catch (error) {
    // 다시 쓰기가 실패해도 첫 초안은 있습니다. 오늘 글을 통째로 잃지 않게 첫 초안으로 갑니다.
    console.warn(`[점검] 다시 쓰기 실패, 첫 초안을 씁니다: ${error.message}`);
  }
}

// 원문에 없는 주소나 옵션이 끝까지 남으면 공개하지 않고 초안으로 저장합니다. 사람이 보고 공개합니다.
const grounded = result.ungrounded.length === 0;
if (!grounded) console.warn('[점검] 원문에 없는 코드가 남아 초안(draft)으로 저장합니다. 확인한 뒤 공개하세요.');
// 남은 것이 없으면 PUBLISH_MODE(4장)를 따릅니다.
const status = grounded ? mode : 'draft';

const row = {
  slug: makeSlug(post.title),
  title: post.title,
  excerpt: post.excerpt,
  content: post.content,
  tags: post.tags,
  status,
  published_at: status === 'published' ? new Date().toISOString() : null,
  // 점검 결과를 글과 함께 남겨 두면, 나중에 어떤 표현이 자주 걸리는지 모아 볼 수 있습니다.
  style: {
    verdict: result.ok ? 'pass' : 'over-limit',
    rewritten,
    first: first.style.problems,
    final: result.style.problems,
    ungroundedFirst: first.ungrounded,
    ungroundedFinal: result.ungrounded,
  },
};
console.log(`[작성] 제목: ${row.title}`);
console.log(`[작성] 슬러그: ${row.slug} (${row.status})`);
console.log(`[작성] 태그: ${row.tags.join(', ')} / 본문 ${row.content.length}자`);

// 7. 저장. 같은 날 같은 제목이면 슬러그가 겹치므로 덮어쓰지 않고 실패로 알립니다.
if (dryRun) {
  console.log('[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:');
  console.log(row.content.slice(0, 400));
} else {
  const { error } = await db.from('posts').insert(row);
  if (error) throw new Error(`저장 실패: ${error.message}`);
  console.log(`[작성] 저장했습니다: /blog/${row.slug}`);
  if (row.status === 'draft') console.log(`[작성] 초안입니다. 읽어 보고 공개하려면: npm run publish -- ${row.slug}`);
}

writeSummary([
  '### 작성',
  `- 제목: ${row.title}`,
  `- 주소: /blog/${row.slug} (${row.status})${dryRun ? ' (dry-run, 저장 안 함)' : ''}`,
  `- 고른 글: ${picked.map((c) => c.title).join(' / ')}`,
  `- 주장: ${thesis}`,
  `- 본문 ${row.content.length}자, 태그 ${row.tags.join(', ')}`,
  `- 점검: ${row.style.verdict}${rewritten ? ' (한 번 다시 씀)' : ''}${result.ok ? '' : `, 남은 문제 ${describeReview(result)}`}`,
  `- 상태: ${row.status}${grounded ? '' : ' (원문에 없는 코드가 남아 공개하지 않음)'}`,
]);
