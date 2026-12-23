import { getBooks } from '@/lib/books';

// 공개하면 바로 보이도록, 빌드할 때가 아니라 열 때마다 DB를 읽습니다.
export const dynamic = 'force-dynamic';

export const metadata = { title: '책 | 혼자 운영되는 블로그' };

export default async function BooksPage() {
  const books = await getBooks();

  return (
    <>
      <h1>책</h1>
      <p className="meta">한 달의 트렌드 기록에서 주제를 골라 AI로 쓰고, 사람이 읽은 뒤 공개한 책입니다.</p>
      {books.length === 0 ? (
        <p>아직 공개한 책이 없습니다.</p>
      ) : (
        <ul className="post-list">
          {books.map((book) => (
            <li key={book.month}>
              <h2>
                <a href={book.url}>{book.title}</a>
              </h2>
              <div className="meta">{book.month} 트렌드 기록으로 씀</div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
