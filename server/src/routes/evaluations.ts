import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';
import { syncCreditToAbc } from '../lib/abcSync';

const router = Router();

// Submit Evaluation
router.post('/:projectId', authenticateToken, requireRole([Role.MENTOR, Role.INDUSTRY, Role.GOVERNMENT]), async (req: AuthRequest, res: Response) => {
  const { projectId } = req.params;
  const { innovationScore, technicalScore, applicabilityScore, feedback } = req.body;

  const evaluation = await prisma.evaluation.create({
    data: {
      projectId,
      evaluatorId: req.user!.userId,
      innovationScore,
      technicalScore,
      applicabilityScore,
      feedback
    }
  });

  // Check if project should be showcased (if it's a good score, for instance > 12 total out of 15)
  const totalScore = innovationScore + technicalScore + applicabilityScore;
  if (totalScore >= 12) {
    await prisma.project.update({
      where: { id: projectId },
      data: { isShowcased: true }
    });
  }

  // Auto-award credits if passing (>= 50%, i.e., 8 or more out of 15)
  if (totalScore >= 8) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { problem: true, application: true }
    });

    if (project && (project as any).problem.creditValue && (project as any).problem.creditCategory) {
      const academicYear = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;
      const semester = new Date().getMonth() < 6 ? 'Even' : 'Odd';
      const proposerId = (project as any).application.proposerId;

      const existing = await prisma.creditAward.findFirst({
        where: { projectId, userId: proposerId }
      });

      if (!existing) {
        const newAward = await prisma.creditAward.create({
          data: {
            userId: proposerId,
            projectId,
            category: (project as any).problem.creditCategory,
            value: (project as any).problem.creditValue,
            academicYear,
            semester
          }
        });
        
        // Trigger async ABC Sync (fire-and-forget)
        syncCreditToAbc(newAward.id).catch(err => {
          console.error('Failed to initiate ABC sync', err);
        });
      }
    }
  }

  res.status(201).json(evaluation);
});

// Get evaluations for Coordinator
router.get('/institution', authenticateToken, requireRole([Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  // In a full implementation, we'd filter by the coordinator's institution.
  // For MVP, return all evaluations to show the functionality.
  const evaluations = await prisma.evaluation.findMany({
    include: {
      project: {
        include: {
          problem: { select: { title: true } }
        }
      },
      evaluator: { select: { email: true, role: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json(evaluations);
});

export default router;
