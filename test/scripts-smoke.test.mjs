// 연습 모드(MOCK_AI=1)와 --dry-run 으로 스크립트를 실제로 돌려 봅니다. DB도 키도 인터넷도 쓰지 않습니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const env = { PATH: process.env.PATH, SKIP_ENV_FILE: '1', MOCK_AI: '1' };

function run(script, extraEnv = {}) {
  return execFileSync(process.execPath, [path.join('scripts', script), '--dry-run'], { cwd: root, env: { ...env, ...extraEnv }, encoding: 'utf8' });
}

test('collect --dry-run 이 연습 피드를 읽는다', () => {
  assert.match(run('collect.mjs'), /중복 제거 후 11건/);
});

test('write --dry-run 이 고정 응답으로 글을 만든다', () => {
  const out = run('write.mjs');
  assert.match(out, /고른 글: Postgres에서 벡터 검색 인덱스를/);
  assert.match(out, /제목: 벡터 검색 인덱스, 만들기 전에 맞춰 둘 것들/);
  assert.match(out, /\[점검\] 다시 쓴 글: 기준 통과/);
});

test('PUBLISH_MODE=draft 면 초안으로 만든다', () => {
  assert.match(run('write.mjs', { PUBLISH_MODE: 'draft' }), /슬러그: .+ \(draft\)/);
});

test('trends --dry-run 이 가짜 임베딩으로 두 주제를 묶는다', () => {
  const out = run('trends.mjs');
  assert.match(out, /묶음 2개, 혼자인 글 6건/);
  assert.match(out, /3건 \(유사도 [0-9.]+\) 벡터 검색/);
});

test('book --dry-run 이 연습 기록으로 요청하고, 연습용 책을 점검한다', () => {
  const book = (...args) => execFileSync(process.execPath, ['scripts/book.mjs', ...args, '--dry-run'], { cwd: root, env, encoding: 'utf8' });
  assert.match(book('request', '2026-11'), /2026-11 책 쓰기를 요청했습니다. 주제 3개/);
  assert.match(book('check', '2026-11', 'fixtures/books/sample'), /점검을 통과했습니다/);
});
