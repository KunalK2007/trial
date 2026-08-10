import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all government schemes
router.get('/', async (req: Request, res: Response) => {
  try {
    const schemes = await prisma.governmentScheme.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(schemes);
  } catch (error) {
    console.error('Error fetching schemes:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// Admin: Add a new scheme
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    
    const { name } = req.body;
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ message: 'Name is required' });
    }

    const scheme = await prisma.governmentScheme.create({
      data: { name: name.trim() }
    });

    res.status(201).json(scheme);
  } catch (error) {
    console.error('Error creating scheme:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export default router;
