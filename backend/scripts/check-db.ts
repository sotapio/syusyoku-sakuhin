/**
 * DB が存在するか・接続できるかを確認するスクリプト。
 * 使い方: pnpm exec ts-node scripts/check-db.ts
 */
import 'dotenv/config';

function checkEnv(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url || url.trim() === '') {
    console.log('❌ DATABASE_URL が設定されていません。');
    console.log('   backend/.env に DATABASE_URL=postgresql://... を追加してください。');
    return false;
  }
  // セキュリティのため URL は表示しない（ホスト名だけ出してもよいが、ここでは未設定かどうかだけ）
  console.log('✅ DATABASE_URL は設定されています。');
  return true;
}

async function main() {
  console.log('--- DB 確認 ---\n');

  if (!checkEnv()) {
    process.exit(1);
  }

  try {
    // アプリと同じ接続設定を使う
    const prisma = (await import('../src/lib/prisma.js')).default;
    await prisma.$connect();
    console.log('✅ DB に接続できました。');

    const count = await prisma.card.count();
    console.log(`   カード件数: ${count}`);
    const userCount = await prisma.user.count();
    console.log(`   ユーザー件数: ${userCount}`);

    await prisma.$disconnect();
  } catch (e: any) {
    console.log('❌ DB 接続に失敗しました。');
    if (e.message) console.log('   ', e.message);
    if (e.code === 'ECONNREFUSED') {
      console.log('   → PostgreSQL が起動していないか、ホスト/ポートが違う可能性があります。');
    }
    process.exit(1);
  }
}

main();
