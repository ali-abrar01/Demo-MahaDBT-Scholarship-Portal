import { NotificationType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { notFound } from '../utils/errors';

export async function notify(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
) {
  return prisma.notification.create({ data: { userId, type, title, message } });
}

export async function listNotifications(userId: string, unreadOnly = false) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { notifications, unreadCount };
}

export async function markRead(userId: string, id: string) {
  const existing = await prisma.notification.findFirst({ where: { id, userId } });
  if (!existing) throw notFound('Notification not found');
  return prisma.notification.update({ where: { id }, data: { isRead: true } });
}

export async function markAllRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: result.count };
}
