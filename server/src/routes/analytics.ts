import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

router.get('/institution', authenticateToken, requireRole([Role.FACULTY, Role.ADMIN]), async (req: AuthRequest, res: Response) => {
  const totalProjects = await prisma.project.count();
  
  const evaluations = await prisma.evaluation.findMany();
  let avgRating = 0;
  if (evaluations.length > 0) {
    const totalScore = evaluations.reduce((acc, ev) => acc + ev.innovationScore + ev.technicalScore + ev.applicabilityScore, 0);
    avgRating = totalScore / evaluations.length;
  }

  // Count SDG distributions
  const problems = await prisma.problem.findMany({ select: { sdgTags: true } });
  const sdgCounts: Record<string, number> = {};
  problems.forEach(p => {
    p.sdgTags.forEach(tag => {
      sdgCounts[tag] = (sdgCounts[tag] || 0) + 1;
    });
  });

  const studentCount = await prisma.user.count({ where: { role: Role.STUDENT } });
  const activeApplications = await prisma.application.count();

  res.json({
    totalProjects,
    avgRating: avgRating.toFixed(2),
    sdgDistribution: sdgCounts,
    participationMetrics: {
      totalStudents: studentCount,
      totalApplications: activeApplications
    }
  });
});

export default router;
