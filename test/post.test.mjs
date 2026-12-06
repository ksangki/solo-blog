import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSlug, parsePick, parsePost, publishMode } from '../scripts/lib/post.mjs';
import { buildPickPrompt } from '../scripts/lib/prompts.mjs';

test('고르기 답에서 번호와 주장을 읽고, 없는 번호와 중복은 버린다', () => {
  const { picks, thesis } = parsePick('PICK: 2, 2, 9, 1\nTHESIS: 한 문장 주장', 5);
  assert.deepEqual(picks, [1, 0]);
  assert.equal(thesis, '한 문장 주장');
});

test('구분선 형식의 답을 제목, 태그, 요약, 본문으로 나눈다', () => {
  const post = parsePost('===TITLE===\n제목\n===TAGS===\n#a, b\n===EXCERPT===\n요약\n===BODY===\n## 소제목\n본문');
  assert.deepEqual(post, { title: '제목', tags: ['a', 'b'], excerpt: '요약', content: '## 소제목\n본문' });
});

test('제목이나 본문이 없으면 오류를 낸다', () => {
  assert.throws(() => parsePost('그냥 글입니다'), /제목이나 본문/);
});

test('슬러그는 한국 날짜와 제목으로 만든다', () => {
  const slug = makeSlug('벡터 검색, 만들기 전에!', new Date('2026-12-05T20:00:00Z'));
  assert.equal(slug, '2026-12-06-벡터-검색-만들기-전에');
});

test('고르기 프롬프트에 최근 글 제목이 들어간다', () => {
  const prompt = buildPickPrompt([{ source: 's', title: '후보', excerpt: '발췌' }], ['어제 쓴 글']);
  assert.match(prompt, /1\. \[s\] 후보/);
  assert.match(prompt, /- 어제 쓴 글/);
});

test('PUBLISH_MODE: 비우면 published, draft는 그대로, 다른 값은 오류', () => {
  assert.equal(publishMode(undefined), 'published');
  assert.equal(publishMode(''), 'published');
  assert.equal(publishMode('draft'), 'draft');
  assert.throws(() => publishMode('drfat'), /published 또는 draft/);
});
