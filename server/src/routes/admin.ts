import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();

// Middleware to ensure ADMIN role
const requireAdmin = (req: AuthRequest, res: Response, next: Function) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Forbidden: Admins only' });
  }
  next();
};

router.get('/outreach-stats', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    // 1. Fetch all institutions (normalized names and tiers)
    const institutions = await prisma.institution.findMany();
    const tierMap = new Map<string, string>(); // normalizedName -> tier
    institutions.forEach(inst => tierMap.set(inst.name, inst.tier));

    // 2. Fetch signups (Students and Faculty)
    const students = await prisma.studentProfile.findMany({ select: { institution: true } });
    const faculties = await prisma.facultyProfile.findMany({ select: { institution: true } });

    // 3. Fetch active participation (projects completed, problems applied to)
    const applications = await prisma.application.findMany({
      include: {
        proposer: { include: { studentProfile: true, facultyProfile: true } }
      }
    });

    const projects = await prisma.project.findMany({
      where: { status: 'COMPLETED' },
      include: {
        application: {
          include: {
            proposer: { include: { studentProfile: true, facultyProfile: true } }
          }
        }
      }
    });

    // Helper to determine tier from raw institution string
    const getTier = (rawName: string | null | undefined) => {
      if (!rawName) return 'Unknown';
      const normalized = rawName.trim().toLowerCase();
      return tierMap.get(normalized) || 'Unknown';
    };

    // Initialize stats
    const stats = {
      'Tier 1': { signups: 0, applications: 0, completedProjects: 0 },
      'Tier 2': { signups: 0, applications: 0, completedProjects: 0 },
      'Tier 3': { signups: 0, applications: 0, completedProjects: 0 },
      'Unknown': { signups: 0, applications: 0, completedProjects: 0 },
    };

    // Aggregate Signups
    students.forEach(s => {
      const tier = getTier(s.institution) as keyof typeof stats;
      stats[tier].signups++;
    });
    faculties.forEach(f => {
      const tier = getTier(f.institution) as keyof typeof stats;
      stats[tier].signups++;
    });

    // Aggregate Applications
    applications.forEach(app => {
      const inst = app.proposer.studentProfile?.institution || app.proposer.facultyProfile?.institution;
      const tier = getTier(inst) as keyof typeof stats;
      stats[tier].applications++;
    });

    // Aggregate Completed Projects
    projects.forEach(p => {
      const inst = p.application.proposer.studentProfile?.institution || p.application.proposer.facultyProfile?.institution;
      const tier = getTier(inst) as keyof typeof stats;
      stats[tier].completedProjects++;
    });

    res.json(stats);
  } catch (error) {
    console.error('Error fetching outreach stats:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

router.get('/scheme-stats', authenticateToken, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const schemes = await prisma.governmentScheme.findMany({
      include: {
        problems: {
          include: {
            projects: true
          }
        }
      }
    });

    const stats = schemes.map(scheme => {
      let activeProjects = 0;
      let completedProjects = 0;

      scheme.problems.forEach(problem => {
        problem.projects.forEach(project => {
          if (project.status === 'COMPLETED') {
            completedProjects++;
          } else {
            activeProjects++;
          }
        });
      });

      return {
        id: scheme.id,
        name: scheme.name,
        problemsCount: scheme.problems.length,
        activeProjects,
        completedProjects
      };
    });

    res.json(stats);
  } catch (error) {
    console.error('Error fetching scheme stats:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export default router;
