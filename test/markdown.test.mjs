import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml } from '../src/lib/markdown.ts';
import { decodeSlug } from '../src/lib/slug.ts';

test('제목, 목록, 문단을 HTML로 바꾼다', () => {
  const html = markdownToHtml('## 하는 일\n\n- 하나\n- 둘\n\n문단입니다.');
  assert.equal(html, '<h2>하는 일</h2>\n<ul><li>하나</li><li>둘</li></ul>\n<p>문단입니다.</p>');
});

test('본문의 HTML 태그는 글자로 남는다', () => {
  const html = markdownToHtml('<script>alert(1)</script>');
  assert.equal(html, '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
});

test('http(s) 링크만 a 태그가 된다', () => {
  assert.match(markdownToHtml('[문서](https://nextjs.org/docs)'), /<a href="https:\/\/nextjs.org\/docs">문서<\/a>/);
  assert.doesNotMatch(markdownToHtml('[나쁜 링크](javascript:alert(1))'), /<a /);
});

test('코드 블록 안은 꾸밈을 바꾸지 않는다', () => {
  const html = markdownToHtml('```bash\necho "**굵게 아님**"\n```');
  assert.equal(html, '<pre><code class="language-bash">echo &quot;**굵게 아님**&quot;</code></pre>');
});

test('한국어 슬러그를 풀고, 잘못된 표기는 그대로 둔다', () => {
  assert.equal(decodeSlug('%EC%B2%AB-%EA%B8%80'), '첫-글');
  assert.equal(decodeSlug('첫-글'), '첫-글');
  assert.equal(decodeSlug('%E0%A4%A'), '%E0%A4%A');
});
