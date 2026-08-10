import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// GET /api/credits/rules - Fetch credit rules for coordinator's institution
router.get('/rules', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(400).json({ message: 'Faculty profile not found' });
    }

    const rules = await prisma.creditRule.findMany({
      where: { institution: profile.institution },
      orderBy: { createdAt: 'desc' }
    });
    res.json(rules);
  } catch (error) {
    console.error('Failed to fetch credit rules', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/credits/rules - Create a credit rule
router.post('/rules', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { category, value, qualifyingCriteria } = req.body;
    
    if (!category || value === undefined || !qualifyingCriteria) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(400).json({ message: 'Faculty profile not found' });
    }

    const rule = await prisma.creditRule.create({
      data: {
        coordinatorId: userId,
        institution: profile.institution,
        category,
        value: Number(value),
        qualifyingCriteria
      }
    });
    res.status(201).json(rule);
  } catch (error) {
    console.error('Failed to create credit rule', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/credits/rules/:id - Delete a credit rule
router.delete('/rules/:id', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;
    
    const rule = await prisma.creditRule.findUnique({ where: { id } });
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }
    
    if (rule.coordinatorId !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await prisma.creditRule.delete({ where: { id } });
    res.json({ message: 'Rule deleted successfully' });
  } catch (error) {
    console.error('Failed to delete credit rule', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/credits/student - Fetch earned credits for student
router.get('/student', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const awards = await prisma.creditAward.findMany({
      where: { userId },
      include: {
        project: {
          select: {
            problem: {
              select: { title: true }
            }
          }
        }
      },
      orderBy: { awardedAt: 'desc' }
    });
    res.json(awards);
  } catch (error) {
    console.error('Failed to fetch student credits', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/credits/institution - Fetch aggregate credit distribution
router.get('/institution', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    if (!profile) {
      return res.status(400).json({ message: 'Faculty profile not found' });
    }

    // Fetch all awards for students in this institution
    const awards = await prisma.creditAward.findMany({
      where: {
        user: {
          studentProfile: {
            institution: profile.institution
          }
        }
      },
      include: {
        user: { select: { email: true, studentProfile: { select: { institution: true, department: true } } } },
        project: { select: { problem: { select: { title: true } } } }
      }
    });

    res.json(awards);
  } catch (error) {
    console.error('Failed to fetch institution credits', error);
    res.status(500).json({ message: 'Server error' });
  }
});

import { syncCreditToAbc } from '../lib/abcSync';

// GET /api/credits/sync-stats - Fetch ABC Sync stats for institution
router.get('/sync-stats', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    if (!profile) return res.status(400).json({ message: 'Profile not found' });

    const awards = await prisma.creditAward.findMany({
      where: { user: { studentProfile: { institution: profile.institution } } },
      select: { abcSyncStatus: true }
    });

    const stats = {
      total: awards.length,
      synced: awards.filter(a => a.abcSyncStatus === 'SYNCED').length,
      failed: awards.filter(a => a.abcSyncStatus === 'FAILED').length,
      pending: awards.filter(a => a.abcSyncStatus === 'PENDING').length,
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/credits/sync/retry - Retry failed ABC syncs
router.post('/sync/retry', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    if (!profile) return res.status(400).json({ message: 'Profile not found' });

    const failedAwards = await prisma.creditAward.findMany({
      where: { 
        user: { studentProfile: { institution: profile.institution } },
        abcSyncStatus: 'FAILED'
      }
    });

    let retryCount = 0;
    for (const award of failedAwards) {
      // Fire async retry
      syncCreditToAbc(award.id).catch(() => {});
      retryCount++;
    }

    res.json({ message: `Triggered retry for ${retryCount} records.` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
