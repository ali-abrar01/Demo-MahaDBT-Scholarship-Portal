import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { notFound } from '../utils/errors';
import { z } from 'zod';
import { listSchemesQuerySchema } from '../validators/common.schema';

type SchemeQuery = z.infer<typeof listSchemesQuerySchema>;

export async function listSchemes(query: SchemeQuery) {
  const where: Prisma.SchemeWhereInput = {
    ...(query.department ? { department: { contains: query.department, mode: 'insensitive' } } : {}),
    ...(query.category ? { categories: { has: query.category } } : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.isActive === undefined ? { isActive: true } : { isActive: query.isActive }),
    ...(query.maxIncome !== undefined ? { incomeLimit: { gte: query.maxIncome } } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { code: { contains: query.search, mode: 'insensitive' as const } },
            { description: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [total, schemes] = await Promise.all([
    prisma.scheme.count({ where }),
    prisma.scheme.findMany({
      where,
      orderBy: { name: 'asc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    schemes,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getScheme(id: string) {
  const scheme = await prisma.scheme.findUnique({
    where: { id },
    include: { _count: { select: { applications: true } } },
  });
  if (!scheme) throw notFound('Scheme not found');
  return scheme;
}

export async function listDepartments() {
  const rows = await prisma.scheme.groupBy({
    by: ['department'],
    where: { isActive: true },
    _count: { department: true },
    orderBy: { department: 'asc' },
  });
  return rows.map((row) => ({ department: row.department, schemeCount: row._count.department }));
}
