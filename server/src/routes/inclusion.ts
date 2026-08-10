import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// GET /api/inclusion/profile
router.get('/profile', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    let profile = await prisma.studentInclusionProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!profile) {
      profile = await prisma.studentInclusionProfile.create({
        data: { userId: req.user!.userId }
      });
    }

    res.json(profile);
  } catch (error) {
    console.error('Error fetching inclusion profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT /api/inclusion/profile
router.put('/profile', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const { gender, ruralBackground, category } = req.body;

    const profile = await prisma.studentInclusionProfile.upsert({
      where: { userId: req.user!.userId },
      update: { gender, ruralBackground, category },
      create: {
        userId: req.user!.userId,
        gender,
        ruralBackground,
        category
      }
    });

    res.json(profile);
  } catch (error) {
    console.error('Error updating inclusion profile:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/inclusion/analytics
// Aggregates demographics across applied, approved, and high-outcome projects
router.get('/analytics', authenticateToken, requireRole([Role.ADMIN, Role.FACULTY]), async (req: AuthRequest, res: Response) => {
  try {
    // Fetch all students with inclusion profiles and their project/app relations
    const students = await prisma.user.findMany({
      where: { role: Role.STUDENT },
      include: {
        inclusionProfile: true,
        proposedApplications: true,
        // Since team members are stored as strings in applications, it's harder to query.
        // We'll approximate by checking if they proposed an application or are linked to a project (proposer).
        // For MVP, tracking the proposer's demographics is sufficient to show the trend.
      }
    });

    const projects = await prisma.project.findMany({
      include: {
        application: true,
        evaluations: true
      }
    });

    // Helper to calculate high outcome
    const isHighOutcome = (project: any) => {
      if (project.status !== 'COMPLETED' || !project.evaluations || project.evaluations.length === 0) return false;
      const totalScore = project.evaluations.reduce((acc: number, ev: any) => acc + ev.innovationScore + ev.applicabilityScore, 0);
      return (totalScore / project.evaluations.length) > 7;
    };

    const highOutcomeProjectAppIds = new Set(projects.filter(isHighOutcome).map(p => p.applicationId));
    const approvedProjectAppIds = new Set(projects.map(p => p.applicationId));

    // Aggregate function
    const initCounts = () => ({
      total: 0,
      gender: { MALE: 0, FEMALE: 0, OTHER: 0, PREFER_NOT_TO_SAY: 0 },
      rural: { RURAL: 0, URBAN: 0, PREFER_NOT_TO_SAY: 0 },
      category: { SC: 0, ST: 0, OBC: 0, EWS: 0, GENERAL: 0, PREFER_NOT_TO_SAY: 0 }
    });

    const results = {
      applied: initCounts(),
      approved: initCounts(),
      highOutcome: initCounts()
    };

    const countDemographics = (bucket: any, profile: any) => {
      bucket.total++;
      if (profile) {
        if (bucket.gender[profile.gender] !== undefined) bucket.gender[profile.gender]++;
        if (bucket.rural[profile.ruralBackground] !== undefined) bucket.rural[profile.ruralBackground]++;
        if (bucket.category[profile.category] !== undefined) bucket.category[profile.category]++;
      } else {
        bucket.gender.PREFER_NOT_TO_SAY++;
        bucket.rural.PREFER_NOT_TO_SAY++;
        bucket.category.PREFER_NOT_TO_SAY++;
      }
    };

    students.forEach(student => {
      const profile = student.inclusionProfile;
      const apps = student.proposedApplications || [];
      
      if (apps.length > 0) {
        countDemographics(results.applied, profile);
      }

      const hasApproved = apps.some(app => approvedProjectAppIds.has(app.id));
      if (hasApproved) {
        countDemographics(results.approved, profile);
      }

      const hasHighOutcome = apps.some(app => highOutcomeProjectAppIds.has(app.id));
      if (hasHighOutcome) {
        countDemographics(results.highOutcome, profile);
      }
    });

    res.json(results);
  } catch (error) {
    console.error('Error fetching inclusion analytics:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
