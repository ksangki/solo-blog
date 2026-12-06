import Link from 'next/link';
import { getPublishedPosts } from '@/lib/posts';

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
