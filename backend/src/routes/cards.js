import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
const router = Router();
// GET My Cards
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const cards = await prisma.card.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
        res.json(cards);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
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
            return res.status(404).json({ error: 'Card not found' });
        }
        // Security: Filter data based on visibilityRules
        // This is a simplified implementation.
        // In production, you'd strictly omit keys not in visibilityRules.
        res.json(card);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// CREATE Card
router.post('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        // layout, theme, visibilityRules, content are JSON
        const { name, layout, theme, visibilityRules, content } = req.body;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        const card = await prisma.card.create({
            data: {
                userId,
                name: name || 'My Card',
                layout: layout || {},
                theme: theme || { backgroundColor: '#ffffff', textColor: '#000000' },
                visibilityRules: visibilityRules || { showName: true },
                content: content ?? {},
            },
        });
        res.status(201).json(card);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// UPDATE Card
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;
        const { name, layout, theme, visibilityRules, content } = req.body;
        // Verify ownership
        const existingCard = await prisma.card.findUnique({ where: { id } });
        if (!existingCard || existingCard.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to edit this card' });
        }
        const updatedCard = await prisma.card.update({
            where: { id },
            data: {
                name,
                layout,
                theme,
                visibilityRules,
                ...(content !== undefined && { content }),
            },
        });
        res.json(updatedCard);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// DELETE Card
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;
        const existingCard = await prisma.card.findUnique({ where: { id } });
        if (!existingCard || existingCard.userId !== userId) {
            return res.status(403).json({ error: 'Not authorized to delete this card' });
        }
        await prisma.card.delete({ where: { id } });
        res.json({ message: 'Card deleted' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
export default router;
