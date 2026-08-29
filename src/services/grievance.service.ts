import { GrievanceStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { forbidden, notFound } from '../utils/errors';
import { makeReference } from '../utils/http';
import { notify } from './notification.service';
import type {
  createGrievanceSchema,
  listGrievancesQuerySchema,
  updateGrievanceSchema,
} from '../validators/common.schema';

type CreateInput = z.infer<typeof createGrievanceSchema>;
type UpdateInput = z.infer<typeof updateGrievanceSchema>;
type ListQuery = z.infer<typeof listGrievancesQuerySchema>;

export async function createGrievance(userId: string, input: CreateInput) {
  const grievance = await prisma.grievance.create({
    data: { ...input, userId, ticketNo: makeReference('GRV'), status: GrievanceStatus.OPEN },
  });

  await notify(
    userId,
    'GRIEVANCE_UPDATED',
    `Grievance ${grievance.ticketNo} registered`,
    'Your grievance has been registered and is now OPEN. You will be notified when it is updated.',
  );

  return grievance;
}

export async function listOwn(userId: string, query: ListQuery) {
  const where: Prisma.GrievanceWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
  };

  const [total, grievances] = await Promise.all([
    prisma.grievance.count({ where }),
    prisma.grievance.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    grievances,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getOwn(userId: string, id: string) {
  const grievance = await prisma.grievance.findUnique({ where: { id } });
  if (!grievance) throw notFound('Grievance not found');
  if (grievance.userId !== userId) throw forbidden('This grievance belongs to another user');
  return grievance;
}

/* ------------------------------- admin side ------------------------------- */

export async function adminList(query: ListQuery) {
  const where: Prisma.GrievanceWhereInput = query.status ? { status: query.status } : {};

  const [total, grievances] = await Promise.all([
    prisma.grievance.count({ where }),
    prisma.grievance.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { user: { select: { id: true, fullName: true, email: true, mobile: true } } },
    }),
  ]);

  return {
    grievances,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function adminGet(id: string) {
  const grievance = await prisma.grievance.findUnique({
    where: { id },
    include: { user: { select: { id: true, fullName: true, email: true, mobile: true } } },
  });
  if (!grievance) throw notFound('Grievance not found');
  return grievance;
}

export async function adminUpdate(id: string, input: UpdateInput) {
  const existing = await prisma.grievance.findUnique({ where: { id } });
  if (!existing) throw notFound('Grievance not found');

  const grievance = await prisma.grievance.update({
    where: { id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.response ? { response: input.response, respondedAt: new Date() } : {}),
    },
  });

  await notify(
    grievance.userId,
    'GRIEVANCE_UPDATED',
    `Grievance ${grievance.ticketNo} updated`,
    input.response
      ? `Status: ${grievance.status}. Response: ${input.response}`
      : `Your grievance status is now ${grievance.status}.`,
  );

  return grievance;
}
