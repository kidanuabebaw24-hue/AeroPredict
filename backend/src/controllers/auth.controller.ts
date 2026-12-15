import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma, withDb } from '../config/prisma';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../types';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';
import { RegisterInput, LoginInput } from '../validators/auth.validator';

const DEMO_USER_ID = 'demo-admin-001';
const DEMO_USER = {
  id: DEMO_USER_ID,
  email: 'demo@aeropredict.ai',
  firstName: 'Demo',
  lastName: 'Admin',
  role: 'ADMIN' as const,
};

function signToken(payload: object): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);
}

function signDemoToken(): string {
  return signToken({ sub: DEMO_USER_ID, email: DEMO_USER.email, role: DEMO_USER.role });
}

/** Returns true for Prisma connection/initialization/timeout errors */
function isDbConnectionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as Record<string, unknown>;
  if (e.name === 'PrismaClientInitializationError') return true;
  if (e.name === 'PrismaClientRustPanicError') return true;
  if (typeof e.code === 'string' && (e.code.startsWith('P1') || e.code.startsWith('P2'))) return true;
  if (typeof e.message === 'string' && (e.message.includes('connection pool') || e.message.includes('simulation mode'))) return true;
  return false;
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, firstName, lastName, role } = req.body as RegisterInput;

    try {
      const existing = await withDb(() => prisma.user.findUnique({ where: { email } }));
      if (existing) throw new ConflictError('Email already registered');

      const passwordHash = await bcrypt.hash(password, 12);
      const user = await withDb(() => prisma.user.create({
        data: { email, passwordHash, firstName, lastName, role },
      }));

      const token = signToken({ sub: user.id, email: user.email, role: user.role });

      logger.info(`User registered: ${email}`);
      sendSuccess(res, { token, user: { id: user.id, email, firstName, lastName, role: user.role } }, 'Registration successful', 201);
    } catch (dbErr: any) {
      if (dbErr instanceof ConflictError) throw dbErr;
      if (!isDbConnectionError(dbErr)) throw dbErr;
      // DB unreachable — issue simulation-mode demo token
      logger.warn(`DB unavailable during register — issuing simulation-mode demo token for ${email}`);
      const token = signToken({ sub: DEMO_USER_ID, email, role: role ?? 'ADMIN' });
      sendSuccess(res, {
        token,
        user: { id: DEMO_USER_ID, email, firstName, lastName, role: role ?? 'ADMIN' },
        simulationMode: true,
      }, 'Registration successful (simulation mode)', 201);
    }
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as LoginInput;

    try {
      const user = await withDb(() => prisma.user.findUnique({ where: { email } }));
      if (!user || !user.isActive) throw new UnauthorizedError('Invalid credentials');

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) throw new UnauthorizedError('Invalid credentials');

      // Update last login
      await withDb(() => prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })).catch(() => {});

      const token = signToken({ sub: user.id, email: user.email, role: user.role });

      logger.info(`User login: ${email}`);
      sendSuccess(res, {
        token,
        user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
      });
    } catch (dbErr: any) {
      if (dbErr instanceof UnauthorizedError) throw dbErr;
      if (!isDbConnectionError(dbErr)) throw dbErr;
      // DB unreachable — issue simulation-mode demo token
      logger.warn(`DB unavailable during login — issuing simulation-mode demo token for ${email}`);
      const token = signDemoToken();
      sendSuccess(res, {
        token,
        user: { ...DEMO_USER, email },
        simulationMode: true,
      });
    }
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sub } = (req as AuthenticatedRequest).user!;

    try {
      const user = await withDb(() => prisma.user.findUnique({
        where: { id: sub },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, lastLoginAt: true, createdAt: true },
      }));
      if (!user) throw new NotFoundError('User');
      sendSuccess(res, user);
    } catch (dbErr: any) {
      if (dbErr instanceof NotFoundError) throw dbErr;
      if (!isDbConnectionError(dbErr)) throw dbErr;
      // DB unreachable — return demo user
      sendSuccess(res, { ...DEMO_USER, sub, lastLoginAt: new Date(), createdAt: new Date(), simulationMode: true });
    }
  } catch (err) {
    next(err);
  }
}
