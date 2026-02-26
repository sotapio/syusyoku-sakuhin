import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
const router = Router();
// GET Own Profile
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const profile = await prisma.profile.findUnique({
            where: { userId },
        });
        if (!profile) {
            return res.status(404).json({ error: 'Profile not found' });
        }
        res.json(profile);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// UPDATE Own Profile
router.put('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { name, bio, company, phone, socialLinks } = req.body;
        const updatedProfile = await prisma.profile.update({
            where: { userId },
            data: {
                name,
                bio,
                company,
                phone,
                socialLinks,
            },
        });
        res.json(updatedProfile);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
export default router;
