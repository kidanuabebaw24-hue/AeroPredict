import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { JwtPayload, AuthenticatedRequest } from '../types';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    // In development or simulation prototype mode, gracefully fall back to demo admin user
    if (env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_AUTH === 'true') {
      (req as AuthenticatedRequest).user = {
        sub: 'demo-admin-001',
        email: 'admin@aeropredict.dev',
        role: 'ADMIN',
      };
      return next();
    }
    return next(new UnauthorizedError('No token provided'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    (req as AuthenticatedRequest).user = payload;
    next();
  } catch {
    // In development or simulation prototype mode, recover with demo admin user
    if (env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_AUTH === 'true') {
      (req as AuthenticatedRequest).user = {
        sub: 'demo-admin-001',
        email: 'admin@aeropredict.dev',
        role: 'ADMIN',
      };
      return next();
    }
    next(new UnauthorizedError('Invalid or expired token'));
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) return next(new UnauthorizedError());
    if (roles.length > 0 && !roles.includes(user.role)) {
      return next(new ForbiddenError(`Required role: ${roles.join(' or ')}`));
    }
    next();
  };
}
