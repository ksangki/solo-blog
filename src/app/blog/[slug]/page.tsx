import { notFound } from 'next/navigation';
import { markdownToHtml } from '@/lib/markdown';
import { getPostBySlug } from '@/lib/posts';
import { decodeSlug } from '@/lib/slug';

type Props = { params: Promise<{ slug: string }> };

export default async function PostPage({ params }: Props) {
  // Next.js 16에서 params는 Promise입니다. await로 꺼낸 뒤, 한국어 슬러그를 위해 한 번 풀어 줍니다.
  const { slug } = await params;
  const post = await getPostBySlug(decodeSlug(slug));
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <div className="meta">{post.publishedAt.slice(0, 10)}</div>
      <ul className="tags">
        {post.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <div dangerouslySetInnerHTML={{ __html: markdownToHtml(post.content) }} />
    </article>
  );
}
