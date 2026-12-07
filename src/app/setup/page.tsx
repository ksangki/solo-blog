import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { APP_ENV, checkEnvNames, probeDatabase } from '../../../scripts/lib/checks.mjs';

export const metadata = { title: '준비 점검 | 혼자 운영되는 블로그' };
// 요청마다 지금 상태를 봅니다.
export const dynamic = 'force-dynamic';

type Check = { ok: boolean; label: string; fix: string };

// 비개발자판: 배포한 화면에서 설정이 맞는지 봅니다. 값은 보여 주지 않고 있음/없음만 보여 줍니다.
// 운영 중에 아무나 보지 않도록 환경 변수 SETUP_PAGE=1 일 때만 열립니다. 다 끝나면 그 변수를 지우세요.
export default async function SetupPage() {
  if (process.env.SETUP_PAGE !== '1') notFound();

  const checks: Check[] = checkEnvNames(process.env, APP_ENV);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey) {
    checks.push(...(await probeDatabase(createClient(url, anonKey, { auth: { persistSession: false } }))));
  } else {
    checks.push({ ok: false, label: 'Supabase 연결: 확인 못 함', fix: '위의 두 값을 먼저 넣으세요.' });
  }
  const failed = checks.filter((c) => !c.ok).length;

  return (
    <>
      <h1>준비 점검</h1>
      <p className="meta">
        {failed === 0 ? '모두 준비됐습니다.' : `고칠 것이 ${failed}개 있습니다.`} 값은 보여 주지 않고, 있는지만 봅니다.
        수집·작성용 키(서비스 롤, Gemini)는 이 화면에 두지 않으므로 내 컴퓨터에서 <code>npm run doctor</code>로 확인하세요.
      </p>
      <ul className="post-list">
        {checks.map((c) => (
          <li key={c.label}>
            <strong>{c.ok ? '✅' : '❌'} {c.label}</strong>
            {!c.ok && <div className="meta">→ {c.fix}</div>}
          </li>
        ))}
      </ul>
      <p className="meta">점검이 끝나면 Vercel 환경 변수에서 SETUP_PAGE 를 지워 이 화면을 닫으세요.</p>
    </>
  );
}
