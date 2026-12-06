import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'supabase', 'migrations');
const sql = fs
  .readdirSync(dir)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => fs.readFileSync(path.join(dir, name), 'utf8'))
  .join('\n');

test('마이그레이션으로 만든 표는 모두 RLS를 켠다', () => {
  const tables = [...sql.matchAll(/create table if not exists (\w+)/gi)].map((m) => m[1]);
  assert.ok(tables.length > 0);
  for (const table of tables) {
    assert.match(sql, new RegExp(`alter table ${table} enable row level security`, 'i'), `${table} 에 RLS가 없습니다`);
  }
});

test('anon에게 쓰기 정책을 주지 않는다', () => {
  assert.doesNotMatch(sql, /for (insert|update|delete|all) to anon/i);
});
