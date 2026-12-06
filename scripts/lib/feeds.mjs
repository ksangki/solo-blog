import fs from 'node:fs';
import path from 'node:path';
import Parser from 'rss-parser';
import { ROOT } from './env.mjs';

// 발췌가 이보다 짧으면 "발췌 없음"으로 표시합니다. 4장에서 이런 글은 본문 주제로 고르지 않습니다.
export const MIN_EXCERPT = 80;

// 사람 확인 페이지가 대신 수집되면 발췌처럼 보이지만 내용이 없습니다.
const BLOCKED_PATTERNS = [/just a moment/i, /enable javascript/i, /checking your browser/i];

// 같은 글을 같은 주소로 보기 위해 주소를 다듬습니다.
// 떼는 것은 #뒤(해시)와 utm_ 로 시작하는 추적 파라미터뿐입니다.
// 쿼리를 통째로 지우면 topic?id=101 과 topic?id=102 가 같은 글이 되어 버립니다.
export function normalizeUrl(raw) {
  try {
    const url = new URL(raw.trim());
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (key.toLowerCase().startsWith('utm_')) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return raw.trim();
  }
}

// HTML 태그를 떼고 공백을 한 칸으로 줄입니다.
export function cleanText(text) {
  return String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasUsableExcerpt(excerpt) {
  if (excerpt.length < MIN_EXCERPT) return false;
  return !BLOCKED_PATTERNS.some((pattern) => pattern.test(excerpt));
}

// 피드 항목 하나를 trends 표의 한 줄 모양으로 바꿉니다.
export function toTrend(item, source) {
  const excerpt = cleanText(item.contentSnippet || item.content || item.summary || '').slice(0, 500);
  return {
    source,
    title: cleanText(item.title),
    url: normalizeUrl(item.link ?? ''),
    excerpt,
    has_excerpt: hasUsableExcerpt(excerpt),
    published_at: item.isoDate ?? null,
  };
}

// 제목 비교용: 대소문자, 공백, 문장 부호를 무시합니다.
function titleKey(title) {
  return title.toLowerCase().replace(/[\s\p{P}]/gu, '');
}

// 주소가 같거나 제목이 같으면 하나만 남깁니다. 먼저 나온 것을 남깁니다.
export function dedupe(trends) {
  const seenUrls = new Set();
  const seenTitles = new Set();
  const result = [];
  for (const trend of trends) {
    const key = titleKey(trend.title);
    if (!trend.url || seenUrls.has(trend.url) || seenTitles.has(key)) continue;
    seenUrls.add(trend.url);
    seenTitles.add(key);
    result.push(trend);
  }
  return result;
}

export function readFeedConfig() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'feeds.json'), 'utf8'));
}

// 피드 하나를 읽습니다. 연습 모드에서는 인터넷 대신 fixtures 파일을 읽습니다.
// 내려받기는 fetch로 하고(15초 제한), rss-parser에는 글자만 넘겨 읽게 합니다.
export async function fetchFeed(feed, { useFixtures, maxItems }) {
  let xml;
  if (useFixtures) {
    xml = fs.readFileSync(path.join(ROOT, feed.fixture), 'utf8');
  } else {
    const response = await fetch(feed.url, {
      headers: { 'User-Agent': 'solo-blog-starter (RSS reader)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    xml = await response.text();
  }
  const parsed = await new Parser().parseString(xml);
  return parsed.items.slice(0, maxItems).map((item) => toTrend(item, feed.name));
}

// 모든 피드를 읽습니다. 피드 하나가 실패해도 나머지는 계속합니다.
export async function fetchAllFeeds({ useFixtures }) {
  const config = readFeedConfig();
  const trends = [];
  const failures = [];
  for (const feed of config.feeds) {
    try {
      trends.push(...(await fetchFeed(feed, { useFixtures, maxItems: config.maxItemsPerFeed })));
    } catch (error) {
      failures.push({ feed: feed.name, message: error.message });
    }
  }
  return { trends: dedupe(trends), failures };
}
