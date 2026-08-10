import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

router.get('/leaderboard', async (req, res: Response) => {
  const { page = 1, limit = 50 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        points: true,
        badges: true
      },
      orderBy: { points: 'desc' },
      skip,
      take
    }),
    prisma.user.count({ where: { points: { gt: 0 } } })
  ]);

  res.json({
    data: users,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  });
});

export default router;
