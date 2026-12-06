import fs from 'node:fs';
import path from 'node:path';

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  publishedAt: string;
};

// 1장에서는 글을 content/posts 폴더의 마크다운 파일로 둡니다.
const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');

// 파일 맨 위 --- 사이의 "이름: 값" 줄을 읽고, 나머지를 본문으로 씁니다.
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

export async function getPublishedPosts(): Promise<Post[]> {
  const files = fs.readdirSync(POSTS_DIR).filter((name) => name.endsWith('.md'));
  return files.map(readPostFile).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const posts = await getPublishedPosts();
  return posts.find((post) => post.slug === slug) ?? null;
}
