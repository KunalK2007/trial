import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import crypto from 'crypto';

const router = Router();

router.post('/generate/:projectId', authenticateToken, async (req: AuthRequest, res: Response) => {
  const projectId = req.params.projectId as string;
  
  // Verify project is completed/evaluated (mocking simple check here)
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { application: true }
  });
  
  if (!project) return res.status(404).json({ message: 'Project not found' });

  const userId = (project as any).application.proposerId; // Simplification: just the proposer for now

  // Generate unique hash
  const hash = crypto.createHash('sha256').update(`${projectId}-${userId}-${Date.now()}`).digest('hex');

  const cert = await prisma.certificate.create({
    data: {
      projectId,
      userId,
      verificationHash: hash
    }
  });

  // Award points to user for completing project
  await prisma.user.update({
    where: { id: userId },
    data: { points: { increment: 500 } }
  });

  res.json(cert);
});

router.get('/verify/:hash', async (req, res: Response) => {
  const { hash } = req.params;
  
  const cert = await prisma.certificate.findUnique({
    where: { verificationHash: hash },
    include: {
      user: { select: { email: true } },
      project: { include: { problem: { select: { title: true } } } }
    }
  });

  if (!cert) return res.status(404).json({ valid: false });

  res.json({
    valid: true,
    issuedTo: cert.user.email,
    projectTitle: cert.project.problem.title,
    issuedAt: cert.issuedAt
  });
});

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const certs = await prisma.certificate.findMany({
      where: { userId },
      include: {
        project: { include: { problem: { select: { title: true } } } }
      },
      orderBy: { issuedAt: 'desc' }
    });
    res.json(certs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
