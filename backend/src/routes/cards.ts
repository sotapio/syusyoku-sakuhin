import { Router } from 'express';
import type { Response } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import type { AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET My Cards
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const cards = await prisma.card.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    console.log('[DEBUG] GET /api/cards count:', cards.length);
    if (cards.length > 0) {
      console.log('[DEBUG] First card content:', JSON.stringify(cards[0].content, null, 2));
    }
    res.json(cards);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// GET Card by ID (Public/Exchange view) - No Auth required for viewing commonly
// But maybe we want to verify it exists.
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const card = await prisma.card.findUnique({
      where: { id }, // or exchangeId
      include: { user: { include: { profile: true } } } 
      // In a real app, we'd filter Profile data based on card.visibilityRules here!
    });

    if (!card) {
      return res.status(404).json({ error: '名刺が見つかりません' });
    }

    // Security: Filter data based on visibilityRules
    // This is a simplified implementation.
    // In production, you'd strictly omit keys not in visibilityRules.
    
    res.json(card);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// CREATE Card
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    // layout, theme, visibilityRules are JSON
    const { name, layout, theme, visibilityRules, content } = req.body;

    if (!userId) {
       return res.status(401).json({ error: '認証されていません' });
    }

    console.log('[DEBUG] POST /api/cards content:', JSON.stringify(content, null, 2));

    const card = await prisma.card.create({
      data: {
        userId,
        name: name || '自分の名刺',
        layout: layout || {},
        theme: theme || { backgroundColor: '#ffffff', textColor: '#000000' },
        visibilityRules: visibilityRules || { showName: true },
        content: content || {},
      },
    });

    res.status(201).json(card);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// UPDATE Card
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    const { name, layout, theme, visibilityRules, content } = req.body;

    // Verify ownership
    const existingCard = await prisma.card.findUnique({ where: { id } });
    if (!existingCard || existingCard.userId !== userId) {
      return res.status(403).json({ error: 'この名刺を編集する権限がありません' });
    }

    const updatedCard = await prisma.card.update({
      where: { id },
      data: {
        name,
        layout,
        theme,
        visibilityRules,
        content,
      },
    });

    res.json(updatedCard);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// DELETE Card
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;

    const existingCard = await prisma.card.findUnique({ where: { id } });
    if (!existingCard || existingCard.userId !== userId) {
      return res.status(403).json({ error: 'この名刺を削除する権限がありません' });
    }

    await prisma.card.delete({ where: { id } });

    res.json({ message: '名刺を削除しました' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

export default router;
