import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';
import { verifyAbcId } from '../lib/abcSync';

const router = Router();

// Get the user's profile
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const role = req.user!.role;
    
    let profile = null;
    
    if (role === Role.STUDENT) {
      profile = await prisma.studentProfile.findUnique({ where: { userId } });
    } else if (role === Role.MENTOR) {
      profile = await prisma.mentorProfile.findUnique({ where: { userId } });
    } else if (role === Role.INDUSTRY) {
      profile = await prisma.industryProfile.findUnique({ where: { userId } });
    } else if (role === Role.GOVERNMENT) {
      profile = await prisma.governmentProfile.findUnique({ where: { userId } });
    } else if (role === Role.FACULTY) {
      profile = await prisma.facultyProfile.findUnique({ where: { userId } });
    }

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    console.error('Failed to fetch profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update ABC ID
router.post('/abc-id', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { abcId } = req.body;

    if (!abcId) {
      return res.status(400).json({ message: 'ABC ID is required' });
    }

    // Verify format locally first
    if (!/^\d{12}$/.test(abcId)) {
      return res.status(400).json({ message: 'ABC ID must be exactly 12 digits' });
    }

    // Simulate verification
    const isVerified = await verifyAbcId(abcId);

    if (!isVerified) {
      return res.status(400).json({ message: 'Invalid ABC ID. Verification failed.' });
    }

    // Save to profile
    const updatedProfile = await prisma.studentProfile.update({
      where: { userId },
      data: {
        abcId,
        abcIdVerified: true
      }
    });

    res.json({ message: 'ABC ID linked successfully', profile: updatedProfile });
  } catch (error) {
    console.error('Failed to update ABC ID:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update preferred language
router.put('/language', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { language } = req.body;

    if (!language) {
      return res.status(400).json({ message: 'Language is required' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { preferredLanguage: language },
      select: { preferredLanguage: true }
    });

    res.json({ message: 'Language updated', preferredLanguage: updatedUser.preferredLanguage });
  } catch (error) {
    console.error('Failed to update language:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
