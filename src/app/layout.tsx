import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: '혼자 운영되는 블로그',
  description: '매일 기술 소식을 모아 글을 쓰는 작은 블로그',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <Link href="/" className="site-name">
            혼자 운영되는 블로그
          </Link>
          <nav>
            <Link href="/blog">블로그</Link>
            <Link href="/trends">트렌드</Link>
            <Link href="/books">책</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">글은 AI가 쓰고, 사람이 고칩니다.</footer>
      </body>
    </html>
  );
}
