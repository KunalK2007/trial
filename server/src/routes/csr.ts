import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';


const router = Router();

// GET /api/csr/report
// Generate CSR Compliance Summary CSV for the logged-in industry partner
router.get('/report', authenticateToken, requireRole([Role.INDUSTRY]), async (req: AuthRequest, res: Response) => {
  try {
    const { year } = req.query; // Financial year start (e.g. 2026 for FY2026-27)
    let startDate: Date;
    let endDate: Date;

    if (year) {
      const startYear = parseInt(year as string, 10);
      startDate = new Date(startYear, 3, 1); // April 1st
      endDate = new Date(startYear + 1, 2, 31, 23, 59, 59); // March 31st next year
    } else {
      // Default to current financial year
      const now = new Date();
      const currentYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      startDate = new Date(currentYear, 3, 1);
      endDate = new Date(currentYear + 1, 2, 31, 23, 59, 59);
    }

    const problems = await prisma.problem.findMany({
      where: {
        posterId: req.user!.userId,
        isCsrEligible: true,
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        projects: {
          include: {
            impactRecords: true
          }
        }
      }
    });

    const reportData = problems.map(problem => {
      // Aggregate data across projects for this problem
      const totalDisbursed = 0; // Simplified since fund tracking was trimmed
      let outcomes = '';
      let impact = '';

      problem.projects.forEach(proj => {
        if (proj.status === 'COMPLETED') {
          proj.impactRecords.forEach(record => {
            outcomes += `Project ${proj.id}: Adopted (${record.isAdopted}). `;
            impact += `${record.impactDescription} (Value: ${record.estimatedValue}). `;
          });
        }
      });

      return {
        'Problem ID': problem.id,
        'Problem Title': problem.title,
        'CSR Category': problem.csrCategory || 'Uncategorized',
        'Amount Committed (INR)': problem.csrBudget || 0,
        'Amount Disbursed (INR)': totalDisbursed, // Mocked since tranche tracking is removed
        'Project Outcomes': outcomes || 'No completed outcomes yet',
        'Beneficiary Impact': impact || 'No verified impact yet'
      };
    });

    if (reportData.length === 0) {
      return res.status(404).json({ message: 'No CSR-eligible problems found for the specified financial year.' });
    }

    const headers = Object.keys(reportData[0]!);
    const csvRows = [
      headers.join(','),
      ...reportData.map(row => headers.map(fieldName => JSON.stringify((row as any)[fieldName])).join(','))
    ];
    const csv = csvRows.join('\r\n');
    
    res.header('Content-Type', 'text/csv');
    res.attachment(`CSR_Compliance_Report_FY${startDate.getFullYear()}-${endDate.getFullYear()}.csv`);
    return res.send(csv);

  } catch (error) {
    console.error('Error generating CSR report:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export default router;
