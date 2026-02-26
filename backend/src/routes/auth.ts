import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { generateToken, hashPassword, comparePassword } from '../utils/auth.js';
import type { Request, Response } from 'express';

const router = Router();

// SIGNUP
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    console.log('Signup Request Body:', req.body);

    if (!email || !password || !name) {
      console.log('Missing fields:', { email, password: !!password, name });
      return res.status(400).json({ error: '必須項目が不足しています' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      console.log('User already exists:', email);
      return res.status(400).json({ error: 'ユーザーは既に存在します' });
    }

    const hashedPassword = await hashPassword(password);

    // Create User and Initial Profile transactionally
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        profile: {
          create: {
            name,
          },
        },
      },
      include: {
        profile: true,
      }
    });

    const token = generateToken(user.id);

    res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.profile?.name } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: '認証情報が不足しています' });
    }

    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { profile: true } 
    });

    if (!user) {
      return res.status(401).json({ error: 'メールアドレスまたはパスワードが正しくありません' });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'メールアドレスまたはパスワードが正しくありません' });
    }

    const token = generateToken(user.id);

    res.json({ token, user: { id: user.id, email: user.email, name: user.profile?.name } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'サーバー内部エラー' });
  }
});

export default router;
