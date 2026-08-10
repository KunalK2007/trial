import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { Role } from '@prisma/client';
import { authLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { z } from 'zod';
import { adminAuth } from '../lib/firebaseAdmin';

const router = Router();

const syncSchema = z.object({
  body: z.object({
    role: z.nativeEnum(Role).optional(),
    profile: z.any().optional(),
  })
});

// Sync Route (Hit after Firebase Auth completes on frontend)
router.post('/sync', authLimiter, validate(syncSchema), async (req: Request, res: Response): Promise<void> => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    res.status(401).json({ message: 'Access Denied: No Token Provided' });
    return;
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const { uid, email } = decodedToken;
    const { role, profile } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Firebase token missing email' });
      return;
    }

    // Try to find the user by UID first
    let user = await prisma.user.findUnique({ where: { firebaseUid: uid } });
    
    if (!user) {
      // If not found by UID, check if they exist by email (migration from old auth)
      user = await prisma.user.findUnique({ where: { email } });
      
      if (user) {
        // Migrate: attach UID
        user = await prisma.user.update({
          where: { id: user.id },
          data: { firebaseUid: uid }
        });
      } else {
        // Create new user (default to STUDENT if role wasn't passed during login of an orphaned Firebase account)
        const newRole = role || 'STUDENT';

        user = await prisma.user.create({
          data: {
            firebaseUid: uid,
            email,
            role: newRole,
            status: ['MENTOR', 'INDUSTRY', 'GOVERNMENT', 'FACULTY'].includes(newRole) ? 'PENDING' : 'APPROVED',
          }
        });

        // Create profile based on role
        if (newRole === 'STUDENT' && profile) {
          await prisma.studentProfile.create({
            data: {
              userId: user.id,
              institution: profile.institution || 'Unknown',
              department: profile.department || 'Unknown',
              year: profile.year || '1',
              skills: profile.skills || []
            }
          });
        } else if (newRole === 'FACULTY' && profile) {
          const rawInstitution = profile.institution || 'Unknown';
          await prisma.facultyProfile.create({
            data: {
              userId: user.id,
              institution: rawInstitution,
              department: profile.department || 'Unknown'
            }
          });

          // Upsert Institution for Outreach & Spotlight mapping
          const normalizedInstitution = rawInstitution.trim().toLowerCase();
          const tier = profile.institutionTier || 'Tier 1';
          
          if (normalizedInstitution && normalizedInstitution !== 'unknown') {
            await prisma.institution.upsert({
              where: { name: normalizedInstitution },
              update: { tier },
              create: {
                name: normalizedInstitution,
                tier
              }
            });
          }
        } else if (newRole === 'GOVERNMENT' && profile) {
          await prisma.governmentProfile.create({
            data: {
              userId: user.id,
              department: profile.department || 'Unknown',
              level: profile.level || 'STATE_CENTRAL',
              region: profile.region || null
            }
          });
        }
      }
    }

    res.json({
      message: 'User synced successfully',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });

  } catch (error) {
    console.error('Sync Error:', error);
    res.status(403).json({ message: 'Invalid Firebase Token' });
    return;
  }
});

export default router;
