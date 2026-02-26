/**
 * カードの content が DB に保存されているか確認する。
 * 使い方: pnpm exec ts-node scripts/inspect-card-content.ts
 */
import 'dotenv/config';

async function main() {
  const prisma = (await import('../src/lib/prisma.js')).default;
  await prisma.$connect();

  const cards = await prisma.card.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, content: true, createdAt: true },
  });

  console.log('--- カードの content 確認 ---\n');
  if (cards.length === 0) {
    console.log('カードは 0 件です。');
    await prisma.$disconnect();
    return;
  }

  for (const c of cards) {
    const raw = c.content as Record<string, unknown> | null | undefined;
    const hasContent = raw && typeof raw === 'object' && Object.keys(raw).length > 0;
    const name = raw?.name ?? '(なし)';
    console.log(`[${c.name}] id: ${c.id.slice(0, 8)}...`);
    console.log(`  content あり: ${hasContent ? 'はい' : 'いいえ'}  name: ${String(name)}`);
    if (hasContent && raw) {
      const keys = Object.keys(raw).filter((k) => k !== 'avatarUrl');
      console.log(`  キー: ${keys.join(', ')}`);
    }
    console.log('');
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
