import fs from 'node:fs';
import path from 'node:path';
import { getSupabase } from './supabase';

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  publishedAt: string;
};

// 2장부터 글은 Supabase의 posts 표에 있습니다.
// 환경 변수가 없으면(아직 DB를 만들기 전) 1장처럼 content/posts 의 샘플 글을 보여 줍니다.
const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');

type PostRow = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  published_at: string;
};

function toPost(row: PostRow): Post {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    tags: row.tags,
    publishedAt: row.published_at,
  };
}

export async function getPublishedPosts(): Promise<Post[]> {
  const supabase = getSupabase();
  if (!supabase) return readSamplePosts();

  // RLS가 published만 돌려주지만, 코드에서도 한 번 더 조건을 겁니다.
  const { data, error } = await supabase
    .from('posts')
    .select('slug, title, excerpt, content, tags, published_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(`글 목록을 읽지 못했습니다: ${error.message}`);
  return (data as PostRow[]).map(toPost);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const supabase = getSupabase();
  if (!supabase) return readSamplePosts().find((post) => post.slug === slug) ?? null;

  const { data, error } = await supabase
    .from('posts')
    .select('slug, title, excerpt, content, tags, published_at')
    .eq('status', 'published')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error(`글을 읽지 못했습니다: ${error.message}`);
  return data ? toPost(data as PostRow) : null;
}

// 1장의 샘플 글 읽기: 파일 맨 위 --- 사이의 "이름: 값" 줄과 본문.
function readSamplePosts(): Post[] {
  const files = fs.readdirSync(POSTS_DIR).filter((name) => name.endsWith('.md'));
  return files.map(readPostFile).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

function readPostFile(fileName: string): Post {
  const raw = fs.readFileSync(path.join(POSTS_DIR, fileName), 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${fileName}: 맨 위에 --- 로 감싼 정보가 없습니다`);

  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }

  return {
    // 파일 이름 대신 slug 항목을 씁니다. macOS는 한글 파일 이름을 다른 방식(NFD)으로 저장할 수 있어서입니다.
    slug: meta.slug,
    title: meta.title,
    excerpt: meta.excerpt ?? '',
    tags: (meta.tags ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
    publishedAt: meta.date,
    content: match[2].trim(),
  };
}
