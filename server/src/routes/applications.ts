import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role, ApplicationStatus } from '@prisma/client';
import { calculateMatchScore } from '../lib/matching';

const router = Router();

// Apply for a problem
router.post('/problem/:id/apply', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  const { id: problemId } = req.params;
  const { proposal, teamMembers } = req.body;

  const problem = await prisma.problem.findUnique({ where: { id: problemId } });
  if (!problem) return res.status(404).json({ message: 'Problem not found' });

  // Get student skills
  const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user!.userId } });
  const studentSkills = profile?.skills || [];
  
  // Calculate match score
  const matchScore = calculateMatchScore(studentSkills, problem.requiredSkills);

  const application = await prisma.application.create({
    data: {
      problemId,
      proposerId: req.user!.userId,
      teamMembers,
      proposal,
      matchScore,
    }
  });

  // Emit notification to poster
  const io = req.app.get('io');
  if (io) {
    const message = `New application for your problem: ${problem.title}`;
    await prisma.notification.create({ data: { userId: problem.posterId, message } });
    io.to(problem.posterId).emit('notification', message);
  }

  res.status(201).json(application);
});

// Get applications for a problem
router.get('/problem/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { id: problemId } = req.params;
  
  const problem = await prisma.problem.findUnique({ where: { id: problemId } });
  if (!problem) return res.status(404).json({ message: 'Problem not found' });

  // Only the poster can view applications
  if (problem.posterId !== req.user!.userId) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const applications = await prisma.application.findMany({
    where: { problemId },
    include: { proposer: { select: { email: true } } },
    orderBy: { matchScore: 'desc' }
  });

  res.json(applications);
});

// Review application (approve/reject)
router.patch('/:id/review', authenticateToken, async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const { status } = req.body; // APPROVED or REJECTED

  const application = await prisma.application.findUnique({
    where: { id: id as string },
    include: { problem: true }
  });

  if (!application) return res.status(404).json({ message: 'Application not found' });
  if ((application as any).problem.posterId !== req.user!.userId) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const updatedApp = await prisma.application.update({
    where: { id: id as string },
    data: { status }
  });

  // If approved, create project
  if (status === ApplicationStatus.APPROVED) {
    await prisma.project.create({
      data: {
        problemId: (application as any).problemId,
        applicationId: application.id
      }
    });
  }

  // Notify proposer
  const io = req.app.get('io');
  if (io) {
    const message = `Your application for ${(application as any).problem.title} was ${status.toLowerCase()}`;
    await prisma.notification.create({ data: { userId: application.proposerId, message } });
    io.to(application.proposerId).emit('notification', message);
  }

  res.json(updatedApp);
});

export default router;
