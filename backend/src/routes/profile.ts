import { Router } from 'express';
import type { Response } from 'express';
import prisma from '../lib/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import type { AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET Own Profile (with plan from User)
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: { user: { select: { plan: true } } },
    });

    if (!profile) {
      return res.status(404).json({ error: 'プロフィールが見つかりません' });
    }

    const { user, ...profileData } = profile;
    res.json({ ...profileData, plan: user?.plan ?? 'FREE' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// UPDATE Own Profile
router.put('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { name, bio, avatarUrl, company, phone, socialLinks } = req.body;

    const updatedProfile = await prisma.profile.update({
      where: { userId },
      data: {
        ...(name != null && { name }),
        ...(bio !== undefined && { bio }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(company !== undefined && { company }),
        ...(phone !== undefined && { phone }),
        ...(socialLinks !== undefined && { socialLinks }),
      },
    });

    res.json(updatedProfile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

export default router;
