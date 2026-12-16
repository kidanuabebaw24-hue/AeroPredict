import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { MOCK_AUDIT_LOGS } from '../data/mockData';

export async function listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = parseInt((req.query.limit as string) || '50', 10) || 50;
    try {
      const logs = await withDb(() =>
        prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: limit,
          include: {
            user: { select: { email: true, firstName: true, lastName: true, role: true } },
          },
        })
      );
      sendSuccess(res, logs);
    } catch {
      sendSuccess(res, MOCK_AUDIT_LOGS.slice(0, limit));
    }
  } catch (err) {
    next(err);
  }
}
