import Link from 'next/link';
import { getPublishedPosts } from '@/lib/posts';

// 요청이 올 때마다 DB에서 읽습니다. 새 글이 저장되면 바로 보입니다.
export const dynamic = 'force-dynamic';

export const metadata = { title: '블로그 | 혼자 운영되는 블로그' };

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  return (
    <>
      <h1>블로그</h1>
      <ul className="post-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <h2>
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <div className="meta">{post.publishedAt.slice(0, 10)}</div>
            <p>{post.excerpt}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
