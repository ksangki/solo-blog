import Link from 'next/link';
import { getPublishedPosts } from '@/lib/posts';

// 요청이 올 때마다 DB에서 읽습니다. 새 글이 저장되면 바로 보입니다.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const posts = (await getPublishedPosts()).slice(0, 3);

  return (
    <>
      <h1>매일 기술 소식을 읽고 한 편씩 씁니다</h1>
      <p>
        이 블로그는 공개 피드에서 개발 소식을 모으고, 그중 서로 이어지는 두세 건을 골라 글을 씁니다. 글은 AI가 쓰고,
        코드가 점검하고, 사람이 고칩니다.
      </p>

      <h2>최근 글</h2>
      <ul className="post-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            <div className="meta">{post.publishedAt.slice(0, 10)}</div>
          </li>
        ))}
      </ul>
      <p>
        <Link href="/blog">글 전체 보기</Link>
      </p>
    </>
  );
}
