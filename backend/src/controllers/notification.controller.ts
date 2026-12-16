import { Request, Response, NextFunction } from 'express';
import { prisma, withDb } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { MOCK_NOTIFICATIONS } from '../data/mockData';

export async function listNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = parseInt((req.query.limit as string) || '30', 10) || 30;
    try {
      const notifications = await withDb(() =>
        prisma.notification.findMany({
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      );
      sendSuccess(res, notifications);
    } catch {
      sendSuccess(res, MOCK_NOTIFICATIONS.slice(0, limit));
    }
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      const updated = await withDb(() =>
        prisma.notification.update({
          where: { id: req.params.id },
          data: { isRead: true },
        })
      );
      sendSuccess(res, updated, 'Notification marked as read');
      return;
    } catch {
      const mock = MOCK_NOTIFICATIONS.find((n) => n.id === req.params.id);
      if (mock) mock.isRead = true;
      sendSuccess(res, mock ?? { id: req.params.id, isRead: true }, 'Notification marked as read');
    }
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    try {
      await withDb(() =>
        prisma.notification.updateMany({
          where: { isRead: false },
          data: { isRead: true },
        })
      );
    } catch {
      for (const n of MOCK_NOTIFICATIONS) {
        n.isRead = true;
      }
    }
    sendSuccess(res, null, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
}
