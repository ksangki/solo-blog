import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeSummary } from '../scripts/lib/summary.mjs';

test('GITHUB_STEP_SUMMARY 가 있으면 그 파일에 덧붙이고, 없으면 아무것도 하지 않는다', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'summary-')), 'summary.md');
  const before = process.env.GITHUB_STEP_SUMMARY;

  delete process.env.GITHUB_STEP_SUMMARY;
  writeSummary(['무시됨']);
  assert.equal(fs.existsSync(file), false);

  process.env.GITHUB_STEP_SUMMARY = file;
  writeSummary(['### 수집', '- 새 글 3건']);
  assert.equal(fs.readFileSync(file, 'utf8'), '### 수집\n- 새 글 3건\n\n');

  if (before === undefined) delete process.env.GITHUB_STEP_SUMMARY;
  else process.env.GITHUB_STEP_SUMMARY = before;
});
