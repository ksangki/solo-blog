import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildGroundingInstruction, findUngrounded } from '../scripts/lib/grounding.mjs';
import { parsePost } from '../scripts/lib/post.mjs';

const source = 'pgvector 소개\nhttps://news.example.org/topic?id=1\nvdb 도구는 --index 옵션을 받습니다. 문서: https://docs.vdb.io';

test('원문에 없는 주소와 처음 보는 도구의 옵션을 찾는다', () => {
  const md = '```bash\nvdb build --index hnsw --memory-budget 2GB\ncurl https://api.made-up.dev/run\n```';
  assert.deepEqual(
    findUngrounded(md, source).map((issue) => issue.value),
    ['vdb --memory-budget', 'api.made-up.dev'],
  );
});

test('원문에 있는 주소, 자리표시자 주소, 흔한 도구의 옵션은 넘어간다', () => {
  const md = '```bash\ncurl https://docs.vdb.io/start\ncurl https://api.example.com/v1\nnpm install --save-exact rss-parser\n```';
  assert.deepEqual(findUngrounded(md, source), []);
});

test('SQL 블록의 -- 는 옵션으로 보지 않는다', () => {
  assert.deepEqual(findUngrounded('```sql\nselect 1; --comment\n```', source), []);
});

test('연습용 초안에서는 지어낸 옵션과 주소를 찾고, 다시 쓴 글에서는 찾지 않는다', () => {
  const read = (name) => parsePost(fs.readFileSync(path.join(import.meta.dirname, '..', 'fixtures', 'ai', name), 'utf8')).content;
  const fixtureSource = fs.readFileSync(path.join(import.meta.dirname, '..', 'fixtures', 'rss', 'geeknews.xml'), 'utf8');
  const issues = findUngrounded(read('write.txt'), fixtureSource);
  assert.deepEqual(issues.map((issue) => issue.value), ['pgvector-tune --index', 'pgvector-tune --memory-budget', 'bench.vectorlab.dev']);
  assert.match(buildGroundingInstruction(issues), /주소: bench\.vectorlab\.dev/);
  assert.deepEqual(findUngrounded(read('rewrite.txt'), fixtureSource), []);
});
