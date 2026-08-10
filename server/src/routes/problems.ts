import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// Get all problems (with optional pagination & filters)
router.get('/', async (req, res: Response) => {
  const { page = 1, limit = 10, domain, difficulty, schemeId, region } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const whereClause: any = { status: 'OPEN' };
  if (domain) whereClause.domain = domain;
  if (difficulty) whereClause.difficulty = difficulty;
  
  if (schemeId) {
    whereClause.governmentSchemes = {
      some: { id: schemeId as string }
    };
  }

  if (region) {
    whereClause.poster = {
      governmentProfile: {
        region: {
          equals: region as string,
          mode: 'insensitive'
        }
      }
    };
  }

  const [problems, total] = await Promise.all([
    prisma.problem.findMany({
      where: whereClause,
      include: { 
        poster: { select: { email: true, role: true } },
        governmentSchemes: true
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take
    }),
    prisma.problem.count({ where: whereClause })
  ]);

  res.json({
    data: problems,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  });
});

// Get single problem
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const problem = await prisma.problem.findUnique({
    where: { id },
    include: {
      poster: {
        select: { id: true, email: true, role: true }
      },
      governmentSchemes: true
    }
  });
  if (!problem) return res.status(404).json({ message: 'Problem not found' });
  res.json(problem);
});

// Create problem
router.post('/', authenticateToken, requireRole([Role.INDUSTRY, Role.GOVERNMENT, Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  const { title, description, domain, difficulty, requiredSkills, sdgTags, attachments, deadline, participationType, schemeIds, isCsrEligible, csrCategory, csrBudget, programIds } = req.body;
  
  // Determine if poster is verified
  let verifiedBadge = false;
  if (req.user?.role === Role.INDUSTRY) {
    const profile = await prisma.industryProfile.findUnique({ where: { userId: req.user.userId }});
    verifiedBadge = profile?.isVerifiedBadge || false;
  } else if (req.user?.role === Role.GOVERNMENT) {
    const profile = await prisma.governmentProfile.findUnique({ where: { userId: req.user.userId }});
    verifiedBadge = profile?.isVerifiedBadge || false;
  }

  const problem = await prisma.problem.create({
    data: {
      title,
      description,
      domain,
      difficulty,
      requiredSkills,
      sdgTags,
      attachments,
      deadline: new Date(deadline),
      participationType,
      posterId: req.user!.userId,
      verifiedBadge,
      isCsrEligible: Boolean(isCsrEligible),
      csrCategory,
      csrBudget: csrBudget ? Number(csrBudget) : null,
      governmentSchemes: schemeIds && Array.isArray(schemeIds) && schemeIds.length > 0 
        ? { connect: schemeIds.map((id: string) => ({ id })) }
        : undefined,
      nationalPrograms: programIds && Array.isArray(programIds) && programIds.length > 0
        ? { connect: programIds.map((id: string) => ({ id })) }
        : undefined
    }
  });

  res.status(201).json(problem);
});

// Update problem credits (Faculty/Coordinator only)
router.put('/:id/credits', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { creditCategory, creditValue } = req.body;

  try {
    const problem = await prisma.problem.update({
      where: { id },
      data: {
        creditCategory,
        creditValue: creditValue ? Number(creditValue) : null
      }
    });
    res.json(problem);
  } catch (error) {
    console.error('Failed to update problem credits', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
