import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
const router = Router();
// POST /api/exchange/connect
// Connect with another user's card
router.post('/connect', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { cardId } = req.body;
        if (!cardId)
            return res.status(400).json({ error: 'Card ID required' });
        if (!userId)
            return res.status(401).json({ error: 'Unauthorized' });
        // Verify card exists
        const card = await prisma.card.findUnique({ where: { id: cardId } });
        if (!card)
            return res.status(404).json({ error: 'Card not found' });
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
            return res.status(200).json({ message: 'Already connected', exchange: existingExchange });
        }
        // Create Exchange
        const exchange = await prisma.exchange.create({
            data: {
                userId,
                cardId,
            },
        });
        res.status(201).json(exchange);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});
export default router;
