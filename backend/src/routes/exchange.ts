import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import type { AuthRequest } from '../middleware/auth.js';
import type { Response } from 'express';

const router = Router();

// GET /api/exchange - List exchanges (cards I received)
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: '認証されていません' });

    const exchanges = await prisma.exchange.findMany({
      where: { userId },
      orderBy: { scannedAt: 'desc' },
      include: {
        card: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });

    res.json(exchanges);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバーエラー' });
  }
});

// POST /api/exchange/connect
// Connect with another user's card
router.post('/connect', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { cardId } = req.body;

    if (!cardId) return res.status(400).json({ error: '名刺IDが必要です' });
    if (!userId) return res.status(401).json({ error: '認証されていません' });

    // Verify card exists
    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card) return res.status(404).json({ error: '名刺が見つかりません' });

    // Helper: Check if already exchanged
    const existingExchange = await prisma.exchange.findUnique({
      where: {
        userId_cardId: {
          userId,
          cardId,
        },
      },
    });

    if (existingExchange) {
       return res.status(200).json({ message: '既に交換済みです', exchange: existingExchange });
    }

    // Create Exchange
    const exchange = await prisma.exchange.create({
      data: {
        userId,
        cardId,
      },
    });
    
    res.status(201).json(exchange);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバーエラー' });
  }
});

export default router;
