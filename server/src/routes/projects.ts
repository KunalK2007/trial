import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import multer from 'multer';
import path from 'path';

const router = Router();

// Setup Multer for local uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// Get projects for the authenticated user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const userId = req.user!.userId;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  
  let whereClause = {};
  if (user?.role === 'STUDENT') {
    whereClause = { application: { proposerId: userId } };
  } else if (user?.role === 'MENTOR') {
    whereClause = { mentorId: userId };
  }

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where: whereClause,
      include: {
        problem: { select: { title: true, domain: true } },
        application: { select: { teamMembers: true } }
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take
    }),
    prisma.project.count({ where: whereClause })
  ]);

  res.json({
    data: projects,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  });
});

// Get project workspace data
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const project = await prisma.project.findUnique({
    where: { id: id as string },
    include: {
      problem: {
        include: { nationalPrograms: true }
      },
      application: { include: { proposer: { select: { email: true } } } },
      mentor: { select: { email: true } },
      messages: { include: { sender: { select: { email: true, role: true } } }, orderBy: { createdAt: 'asc' } },
      kanbanTasks: { orderBy: { createdAt: 'asc' } },
      milestones: { orderBy: { targetDate: 'asc' } },
      fileAttachments: { include: { uploader: { select: { email: true } } }, orderBy: { createdAt: 'desc' } }
    }
  });

  if (!project) return res.status(404).json({ message: 'Project not found' });
  res.json(project);
});

// Update GitHub URL
router.patch('/:id/github', authenticateToken, async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const { githubRepoUrl } = req.body;
  const project = await prisma.project.update({
    where: { id: id as string },
    data: { githubRepoUrl, lastActivityAt: new Date() }
  });
  res.json(project);
});

// Upload File
router.post('/:id/upload', authenticateToken, upload.single('file'), async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  const fileUrl = `/uploads/${req.file.filename}`;
  const fileRecord = await prisma.fileAttachment.create({
    data: {
      projectId: id,
      uploaderId: req.user!.userId,
      fileName: req.file.originalname,
      fileUrl
    },
    include: { uploader: { select: { email: true } } }
  });

  await prisma.project.update({ where: { id: id as string }, data: { lastActivityAt: new Date() } });
  res.json(fileRecord);
});

// Get Progress and Health Status
router.get('/:id/progress', authenticateToken, async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const project = await prisma.project.findUnique({
    where: { id: id as string },
    include: { kanbanTasks: true, milestones: true }
  });
  if (!project) return res.status(404).json({ message: 'Project not found' });

  const totalTasks = (project as any).kanbanTasks.length;
  const doneTasks = (project as any).kanbanTasks.filter((t: any) => t.status === 'DONE').length;
  const taskProgress = totalTasks === 0 ? 0 : (doneTasks / totalTasks) * 100;

  const totalMilestones = (project as any).milestones.length;
  const doneMilestones = (project as any).milestones.filter((m: any) => m.isCompleted).length;
  const milestoneProgress = totalMilestones === 0 ? 0 : (doneMilestones / totalMilestones) * 100;

  // Simple average for total progress
  let progress = 0;
  if (totalTasks > 0 && totalMilestones > 0) progress = (taskProgress + milestoneProgress) / 2;
  else if (totalTasks > 0) progress = taskProgress;
  else if (totalMilestones > 0) progress = milestoneProgress;

  // Health Status
  const daysInactive = (Date.now() - project.lastActivityAt.getTime()) / (1000 * 60 * 60 * 24);
  let health = 'On Track';
  if (daysInactive > 10) health = 'Stalled';
  else if (daysInactive > 5) health = 'At Risk';

  res.json({ progress: Math.round(progress), health, lastActivityAt: project.lastActivityAt });
});

import { calculateSimilarity } from '../lib/similarity';

// Submit Final Report for Evaluation
router.post('/:id/submit-final', authenticateToken, async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const { finalReportText, demoVideoUrl } = req.body;

  // Fetch all other final reports to check similarity
  const otherProjects = await prisma.project.findMany({
    where: { 
      id: { not: id },
      finalReportText: { not: null }
    }
  });

  let maxSimilarity = 0;
  for (const other of otherProjects) {
    if (other.finalReportText) {
      const score = calculateSimilarity(finalReportText, other.finalReportText);
      if (score > maxSimilarity) maxSimilarity = score;
    }
  }

  const updatedProject = await prisma.project.update({
    where: { id: id as string },
    data: {
      finalReportText,
      demoVideoUrl,
      similarityScore: maxSimilarity * 100, // percentage
      isReadyForEvaluation: true
    }
  });

  res.json(updatedProject);
});

// PUT /api/projects/:id/sih-checklist
router.put('/:id/sih-checklist', authenticateToken, requireRole(['MENTOR']), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { problemClarity, prototypeStatus, presentation, eligibility } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: id as string }
    });

    if (!project || project.mentorId !== req.user!.userId) {
      return res.status(403).json({ message: 'Access denied. You are not the mentor for this project.' });
    }

    const updatedProject = await prisma.project.update({
      where: { id: id as string },
      data: {
        sihChecklist: {
          problemClarity: Boolean(problemClarity),
          prototypeStatus: Boolean(prototypeStatus),
          presentation: Boolean(presentation),
          eligibility: Boolean(eligibility)
        }
      }
    });

    res.json(updatedProject);
  } catch (error) {
    console.error('Error updating SIH checklist:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
