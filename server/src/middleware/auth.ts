import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebaseAdmin';
import { prisma } from '../lib/prisma';
import { Role } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    userId: string;
    email: string;
    role: Role;
  };
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Access Denied: No Token Provided!' });
    return;
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    // Note: To map the Firebase UID to our Postgres user ID, we typically do this in the route, 
    // or we fetch the Postgres user here. Since many routes expect `req.user.userId` to be our DB id,
    // we need to look up the DB user by firebaseUid.
    
    // Instead of querying the DB on every single request, a more robust way is to set Custom Claims 
    // on the Firebase user containing the Postgres ID. 
    // For simplicity right now, we will query the DB here.
    const { prisma } = require('../lib/prisma');
    const user = await prisma.user.findUnique({ where: { firebaseUid: decodedToken.uid } });
    
    if (!user) {
       res.status(401).json({ message: 'User not synced in database' });
       return;
    }

    req.user = { id: user.id, userId: user.id, email: user.email, role: user.role };
    next();
  } catch (error) {
    res.status(403).json({ message: 'Invalid Token' });
    return;
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden: Insufficient Permissions' });
      return;
    }
    next();
  };
};
