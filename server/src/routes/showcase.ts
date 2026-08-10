import { Router } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// Get public showcase gallery
router.get('/', async (req, res) => {
  const { page = 1, limit = 10, schemeId } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const whereClause: any = { isShowcased: true };
  
  if (schemeId) {
    whereClause.problem = {
      governmentSchemes: {
        some: { id: schemeId as string }
      }
    };
  }

  const [projects, total, institutions] = await Promise.all([
    prisma.project.findMany({
      where: whereClause,
      include: {
        problem: { 
          select: { title: true, domain: true, sdgTags: true, governmentSchemes: true } 
        },
        application: { include: { proposer: { include: { studentProfile: true, facultyProfile: true } } } },
        evaluations: true,
        impactRecords: true
      },
      orderBy: { upvotes: 'desc' },
      skip,
      take
    }),
    prisma.project.count({ where: whereClause }),
    prisma.institution.findMany()
  ]);

  const tierMap = new Map<string, string>();
  institutions.forEach(inst => tierMap.set(inst.name, inst.tier));

  const projectsWithTier = projects.map(p => {
    const instName = p.application.proposer.studentProfile?.institution || p.application.proposer.facultyProfile?.institution || '';
    const normalized = instName.trim().toLowerCase();
    const tier = tierMap.get(normalized) || 'Tier 1'; // Default to Tier 1 if not found
    
    // We clean up the big payload slightly for the frontend
    const proposerEmail = p.application.proposer.email;
    return {
      ...p,
      application: {
        ...p.application,
        proposer: {
          email: proposerEmail
        }
      },
      institutionTier: tier
    };
  });

  res.json({
    data: projectsWithTier,
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take)
    }
  });
});

// Upvote a showcased project
router.post('/:id/upvote', async (req, res) => {
  const { id } = req.params;
  const project = await prisma.project.update({
    where: { id },
    data: { upvotes: { increment: 1 } }
  });
  res.json(project);
});

export default router;
