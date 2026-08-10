import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// GET /api/digilocker/connect - Initiate OAuth (Stub)
router.get('/connect', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    // In a real flow, this would return an authorization URL for DigiLocker
    const mockAuthUrl = `/mock-digilocker?client_id=collab_platform&state=${req.user!.userId}`;
    res.json({ url: mockAuthUrl });
  } catch (error) {
    console.error('Failed to initiate DigiLocker connect', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/digilocker/callback - Handle OAuth Callback (Stub)
router.post('/callback', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { authCode, status } = req.body;

    // Handle Cancelled / Denied
    if (status === 'DENIED') {
      await prisma.digilockerAudit.create({
        data: { userId, action: 'OAUTH_CONNECT', status: 'DENIED' }
      });
      return res.status(400).json({ message: 'DigiLocker connection was cancelled.' });
    }

    // Handle random failure simulation (1 in 5 chance)
    const isRandomFailure = Math.random() < 0.2;
    if (isRandomFailure) {
      await prisma.digilockerAudit.create({
        data: { userId, action: 'OAUTH_CONNECT', status: 'FAILED' }
      });
      return res.status(500).json({ message: 'Simulated DigiLocker API failure. Please try again.' });
    }

    // Handle Success
    if (status === 'SUCCESS' && authCode === 'mock_auth_code_123') {
      await prisma.studentProfile.update({
        where: { userId },
        data: { digilockerStatus: 'CONNECTED' }
      });

      await prisma.digilockerAudit.create({
        data: { userId, action: 'OAUTH_CONNECT', status: 'SUCCESS' }
      });

      return res.json({ message: 'Successfully connected to DigiLocker', status: 'CONNECTED' });
    }

    // Default bad request
    res.status(400).json({ message: 'Invalid callback parameters' });
  } catch (error) {
    console.error('Failed to handle DigiLocker callback', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/digilocker/certificates/:id/push - Push certificate to DigiLocker
router.post('/certificates/:id/push', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const cert = await prisma.certificate.findUnique({
      where: { id },
      include: { user: { include: { studentProfile: true } } }
    });

    if (!cert) return res.status(404).json({ message: 'Certificate not found' });
    if ((cert as any).userId !== userId) return res.status(403).json({ message: 'Forbidden' });
    if (((cert as any).user as any).studentProfile?.digilockerStatus !== 'CONNECTED') {
      return res.status(400).json({ message: 'DigiLocker is not connected' });
    }

    // Simulate pushing document
    const isSuccess = Math.random() > 0.1; // 90% success

    if (isSuccess) {
      await prisma.certificate.update({
        where: { id },
        data: { digilockerStatus: 'PUSHED' }
      });

      await prisma.digilockerAudit.create({
        data: { userId, action: 'PUSH_CERTIFICATE', status: 'SUCCESS' }
      });

      return res.json({ message: 'Certificate successfully pushed to DigiLocker' });
    } else {
      await prisma.certificate.update({
        where: { id },
        data: { digilockerStatus: 'FAILED' }
      });

      await prisma.digilockerAudit.create({
        data: { userId, action: 'PUSH_CERTIFICATE', status: 'FAILED' }
      });

      return res.status(500).json({ message: 'Failed to push certificate. Network error.' });
    }
  } catch (error) {
    console.error('Failed to push certificate', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/digilocker/documents - Pull verified documents (Stub)
router.get('/documents', authenticateToken, requireRole([Role.STUDENT]), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const profile = await prisma.studentProfile.findUnique({ where: { userId } });

    if (profile?.digilockerStatus !== 'CONNECTED') {
      return res.status(400).json({ message: 'DigiLocker not connected' });
    }

    await prisma.digilockerAudit.create({
      data: { userId, action: 'PULL_DOCUMENT', status: 'SUCCESS' }
    });

    // Return mock documents
    res.json([
      { id: 'doc_1', type: 'Class X Marksheet', issuedBy: 'CBSE', date: '2019-05-20' },
      { id: 'doc_2', type: 'Class XII Marksheet', issuedBy: 'CBSE', date: '2021-05-28' },
      { id: 'doc_3', type: 'Aadhaar Card', issuedBy: 'UIDAI', date: '2015-08-10' }
    ]);
  } catch (error) {
    console.error('Failed to pull documents', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
