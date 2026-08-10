import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// GET /api/pipeline/programs
// Fetch all national programs
router.get('/programs', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const programs = await prisma.nationalProgram.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(programs);
  } catch (error) {
    console.error('Error fetching national programs:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/pipeline/queue
// Fetch high-potential completed projects for the Startup India Pipeline
router.get('/queue', authenticateToken, requireRole([Role.ADMIN, Role.FACULTY, Role.INDUSTRY]), async (req: AuthRequest, res: Response) => {
  try {
    // If industry, verify they are an incubation partner
    if (req.user!.role === Role.INDUSTRY) {
      const profile = await prisma.industryProfile.findUnique({
        where: { userId: req.user!.userId }
      });
      if (!profile?.isIncubationPartner) {
        return res.status(403).json({ message: 'Access denied. Must be an Incubation Partner.' });
      }
    }

    const completedProjects = await prisma.project.findMany({
      where: {
        status: 'COMPLETED'
      },
      include: {
        problem: true,
        evaluations: true,
        nationalPrograms: true,
        incubationConnections: {
          where: {
            incubatorId: req.user!.userId
          }
        }
      }
    });

    const threshold = Number(process.env.STARTUP_PIPELINE_THRESHOLD) || 7;

    const pipelineProjects = completedProjects.filter(project => {
      // Calculate average innovation + applicability score across all evaluations
      if (project.evaluations.length === 0) return false;
      
      const totalScore = project.evaluations.reduce((acc, ev) => acc + ev.innovationScore + ev.applicabilityScore, 0);
      const avgScore = totalScore / project.evaluations.length;
      
      return avgScore > threshold;
    });

    res.json(pipelineProjects);
  } catch (error) {
    console.error('Error fetching pipeline queue:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/pipeline/connect
// Incubator expresses interest in a project
router.post('/connect', authenticateToken, requireRole([Role.INDUSTRY]), async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.body;

    const profile = await prisma.industryProfile.findUnique({
      where: { userId: req.user!.userId }
    });
    if (!profile?.isIncubationPartner) {
      return res.status(403).json({ message: 'Access denied. Must be an Incubation Partner.' });
    }

    const existingConnection = await prisma.incubationConnection.findFirst({
      where: {
        incubatorId: req.user!.userId,
        projectId
      }
    });

    if (existingConnection) {
      return res.status(400).json({ message: 'Interest already expressed for this project.' });
    }

    const connection = await prisma.incubationConnection.create({
      data: {
        incubatorId: req.user!.userId,
        projectId
      }
    });

    // Also notify the students/mentors (mock implementation for now)
    await prisma.notification.create({
      data: {
        userId: req.user!.userId, // Should notify project owners, just notifying self for demo
        message: `An incubation partner has expressed interest in project ${projectId}.`
      }
    });

    res.status(201).json(connection);
  } catch (error) {
    console.error('Error creating connection:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
