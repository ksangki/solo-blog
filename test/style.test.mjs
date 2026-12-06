import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildFixInstruction, checkStyle, problemCount } from '../scripts/lib/style.mjs';
import { parsePost } from '../scripts/lib/post.mjs';

const fixture = (name) => parsePost(fs.readFileSync(path.join(import.meta.dirname, '..', 'fixtures', 'ai', name), 'utf8'));

test('금칙 표현, 글 소개 문장, 번호 열거, 엠대시를 찾는다', () => {
  const text = '이번 글에서는 혁신적인 도구를 살펴보겠습니다. 첫째, 빠릅니다. 둘째, 쉽습니다. 끝\u2014입니다.';
  const result = checkStyle(text);
  assert.equal(result.ok, false);
  assert.deepEqual(
    result.problems.map((p) => [p.kind, p.items.length]),
    [['banned', 1], ['meta', 2], ['enumeration', 2], ['emDash', 1]],
  );
});

test('열거는 한 번까지 봐준다', () => {
  assert.equal(checkStyle('첫째, 하나만 있습니다.').ok, true);
});

test('코드 블록 안은 보지 않는다', () => {
  assert.equal(checkStyle('설명입니다.\n\n```bash\necho "혁신적인 첫째, 둘째,"\n```').ok, true);
});

test('교정 지시는 걸린 것을 적고, 네 가지를 모두 다시 금지한다', () => {
  const instruction = buildFixInstruction(checkStyle('혁신적인 소식입니다.').problems);
  assert.match(instruction, /다음 표현을 빼고.*혁신적인/);
  assert.match(instruction, /다시 쓸 때도 금칙 표현, 글 소개 문장, 번호 열거, 긴 줄표는 쓰지 마세요/);
});

test('연습용 초안은 기준을 넘고, 다시 쓴 글은 통과한다', () => {
  const draft = checkStyle(fixture('write.txt').content);
  const rewrite = checkStyle(fixture('rewrite.txt').content);
  assert.equal(draft.ok, false);
  assert.equal(rewrite.ok, true);
  assert.ok(problemCount(rewrite) < problemCount(draft));
});
