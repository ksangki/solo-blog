import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { briefText, checkBook, isMonth, isMonthOver, monthToMarkdown, previousMonthKST, weeksOfMonth } from '../scripts/lib/book.mjs';

const sample = path.join(import.meta.dirname, '..', 'fixtures', 'books', 'sample');

// 연습용 책을 임시 폴더에 복사해 한 군데씩 망가뜨려 봅니다.
function copySample(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'book-test-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  const dir = path.join(root, 'trend-2026-11');
  fs.cpSync(sample, dir, { recursive: true });
  return dir;
}

test('지난달은 한국 날짜로 센다', () => {
  assert.equal(previousMonthKST(new Date('2026-12-07T23:10:00Z')), '2026-11');
  assert.equal(previousMonthKST(new Date('2026-12-31T15:00:00Z')), '2026-12'); // 한국은 이미 1월 1일
  assert.equal(previousMonthKST(new Date('2027-01-07T23:10:00Z')), '2026-12');
});

test('달 표기를 확인한다', () => {
  assert.ok(isMonth('2026-11'));
  for (const bad of ['2026-13', '2026-1', '2026-11-30', '', undefined]) assert.equal(isMonth(bad), false);
});

test('한 주는 월요일이 든 달에만 들어간다', () => {
  assert.deepEqual(weeksOfMonth('2026-11'), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
  assert.deepEqual(weeksOfMonth('2026-12'), ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
});

test('마지막 주가 끝나야 그 달이 끝난다', () => {
  assert.equal(isMonthOver('2026-11', new Date('2026-12-06T14:59:59Z')), false);
  assert.equal(isMonthOver('2026-11', new Date('2026-12-06T15:00:00Z')), true); // 12월 7일 00:00 KST
});

test('월간 예약이 도는 때에는 어느 달이든 지난달이 끝나 있다', () => {
  for (let i = 0; i < 48; i++) {
    const run = new Date(Date.UTC(2026, i, 7, 23, 10));
    assert.ok(isMonthOver(previousMonthKST(run), run), run.toISOString());
  }
});

test('한 달 기록을 주별로 이어 붙이고 원문 주소를 남긴다', () => {
  const rows = JSON.parse(fs.readFileSync(path.join(sample, '..', 'trend-topics.json'), 'utf8'));
  const md = monthToMarkdown('2026-11', rows);
  assert.match(md, /^# 2026-11 트렌드 기록\n\n3주, 주제 3개\n/);
  assert.equal(md.match(/^## 2026-11-\d\d 주 트렌드 기록$/gm).length, 3);
  assert.equal(md.match(/^- \[.+\]\(https:/gm).length, 7);
});

test('집필 요청서는 원문 확인과 승인, 비공개를 요구한다', () => {
  const brief = briefText('2026-11');
  assert.match(brief, /2026년 11월/);
  assert.match(brief, /원문을 열어 확인/);
  assert.match(brief, /승인을 기다린다/);
  assert.match(brief, /공개는 저자가 정한다/);
});

test('다 된 책은 통과한다', () => {
  assert.deepEqual(checkBook(sample), { title: '테스트를 맡긴 뒤에', links: 1, images: 1, problems: [] });
});

test('남은 표시, 빠진 그림, 마지막 BLOCK, 없는 EPUB을 잡는다', (t) => {
  const dir = copySample(t);
  fs.appendFileSync(path.join(dir, '04_manuscript.md'), '\n40% 빨라졌다 (사실 확인 필요)\n');
  fs.appendFileSync(path.join(dir, '05_acceptance.md'), '\n**BLOCK**\n');
  fs.rmSync(path.join(dir, 'figures', 'fig-1-1.svg'));
  fs.rmSync(path.join(dir, '테스트를-맡긴-뒤에-v0.1.0.epub'));
  // 같은 하네스 폴더에 있는 다른 책의 EPUB은 세지 않습니다.
  fs.writeFileSync(path.join(dir, '..', '다른-책-v1.0.0.epub'), '');
  assert.deepEqual(checkBook(dir).problems, [
    '원고에 (사실 확인 필요) 표시가 1곳 남아 있습니다',
    '그림 파일이 없습니다: figures/fig-1-1.svg',
    '마지막 인수 판정이 BLOCK 입니다',
    'EPUB 파일을 찾지 못했습니다',
  ]);
});

test('EPUB은 하네스 폴더에 있어도 찾는다', (t) => {
  const dir = copySample(t);
  const name = '테스트를-맡긴-뒤에-v0.1.0.epub';
  fs.renameSync(path.join(dir, name), path.join(dir, '..', name));
  assert.deepEqual(checkBook(dir).problems, []);
});

test('빈 폴더는 없는 파일을 모두 알려 준다', (t) => {
  const dir = copySample(t);
  fs.rmSync(dir, { recursive: true });
  fs.mkdirSync(dir);
  assert.equal(checkBook(dir).problems.length, 4);
});
