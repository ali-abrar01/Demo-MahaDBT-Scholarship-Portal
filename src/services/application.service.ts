import { ApplicationStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors';
import { makeReference } from '../utils/http';
import { assertEligible } from './eligibility.service';
import { notify } from './notification.service';
import type {
  changeStatusSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/common.schema';

type CreateInput = z.infer<typeof createApplicationSchema>;
type UpdateInput = z.infer<typeof updateApplicationSchema>;
type ListQuery = z.infer<typeof listApplicationsQuerySchema>;
type StatusInput = z.infer<typeof changeStatusSchema>;

/** Workflow graph for the demo portal. */
export const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: ['SUBMITTED'],
  SUBMITTED: ['UNDER_SCRUTINY', 'REJECTED'],
  UNDER_SCRUTINY: ['INSTITUTE_VERIFICATION', 'REJECTED'],
  INSTITUTE_VERIFICATION: ['DEPARTMENT_VERIFICATION', 'REJECTED'],
  DEPARTMENT_VERIFICATION: ['APPROVED', 'REJECTED'],
  APPROVED: ['PAYMENT_PENDING', 'REJECTED'],
  PAYMENT_PENDING: ['PAID'],
  REJECTED: [],
  PAID: [],
};

const detailInclude = {
  scheme: {
    select: {
      id: true,
      code: true,
      name: true,
      department: true,
      benefitAmount: true,
      requiredDocuments: true,
    },
  },
  documents: { orderBy: { createdAt: 'asc' } },
  statusHistory: {
    orderBy: { createdAt: 'asc' },
    include: { changedBy: { select: { id: true, fullName: true, role: true } } },
  },
} satisfies Prisma.ApplicationInclude;

export async function createDraft(userId: string, input: CreateInput) {
  const { profile, scheme, reasons } = await assertEligible(userId, input.schemeId);
  if (!scheme.isActive) throw badRequest('This scheme is not accepting applications');
  if (reasons.length > 0) {
    throw badRequest('You are not eligible for this scheme', reasons);
  }

  const duplicate = await prisma.application.findFirst({
    where: { userId, schemeId: input.schemeId, academicYear: input.academicYear },
    select: { applicationNo: true, status: true },
  });
  if (duplicate) {
    throw conflict(
      `You already have an application (${duplicate.applicationNo}, ${duplicate.status}) for this scheme in ${input.academicYear}`,
    );
  }

  const application = await prisma.application.create({
    data: {
      applicationNo: makeReference('MDBT'),
      userId,
      schemeId: input.schemeId,
      academicYear: input.academicYear,
      type: input.type,
      status: ApplicationStatus.DRAFT,
      instituteName: profile.instituteName,
      courseName: profile.courseName,
      courseYear: profile.courseYear,
      requestedAmount: scheme.benefitAmount,
      statusHistory: {
        create: { toStatus: ApplicationStatus.DRAFT, remarks: 'Draft created', changedById: userId },
      },
    },
    include: detailInclude,
  });

  return application;
}

export async function updateDraft(userId: string, id: string, input: UpdateInput) {
  const application = await prisma.application.findUnique({ where: { id } });
  if (!application) throw notFound('Application not found');
  if (application.userId !== userId) throw forbidden('This application belongs to another user');
  if (application.status !== ApplicationStatus.DRAFT) {
    throw badRequest('Only DRAFT applications can be edited');
  }

  return prisma.application.update({ where: { id }, data: input, include: detailInclude });
}

export async function submit(userId: string, id: string) {
  const application = await prisma.application.findUnique({
    where: { id },
    include: { scheme: true, documents: true },
  });
  if (!application) throw notFound('Application not found');
  if (application.userId !== userId) throw forbidden('This application belongs to another user');
  if (application.status !== ApplicationStatus.DRAFT) {
    throw badRequest(`Application is already ${application.status}`);
  }

  const uploaded = new Set(application.documents.map((doc) => doc.type));
  const missing = application.scheme.requiredDocuments.filter((type) => !uploaded.has(type));
  if (missing.length > 0) {
    throw badRequest('Required documents are missing', missing);
  }

  const [updated] = await prisma.$transaction([
    prisma.application.update({
      where: { id },
      data: {
        status: ApplicationStatus.SUBMITTED,
        submittedAt: new Date(),
        statusHistory: {
          create: {
            fromStatus: ApplicationStatus.DRAFT,
            toStatus: ApplicationStatus.SUBMITTED,
            remarks: 'Application submitted by applicant',
            changedById: userId,
          },
        },
      },
      include: detailInclude,
    }),
  ]);

  await notify(
    userId,
    'APPLICATION_SUBMITTED',
    'Application submitted',
    `Your application ${updated.applicationNo} for ${application.scheme.name} has been submitted successfully.`,
  );

  return updated;
}

export async function listForUser(userId: string, query: ListQuery) {
  const where: Prisma.ApplicationWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.schemeId ? { schemeId: query.schemeId } : {}),
  };

  const [total, applications] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { scheme: { select: { id: true, code: true, name: true, department: true } } },
    }),
  ]);

  return {
    applications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getForUser(userId: string, id: string) {
  const application = await prisma.application.findUnique({ where: { id }, include: detailInclude });
  if (!application) throw notFound('Application not found');
  if (application.userId !== userId) throw forbidden('This application belongs to another user');
  return application;
}

/** Public-ish tracking by application number (still requires a logged-in user). */
export async function trackByNumber(applicationNo: string) {
  const application = await prisma.application.findUnique({
    where: { applicationNo },
    select: {
      applicationNo: true,
      academicYear: true,
      type: true,
      status: true,
      submittedAt: true,
      approvedAt: true,
      paidAt: true,
      disbursedAmount: true,
      remarks: true,
      rejectionReason: true,
      scheme: { select: { code: true, name: true, department: true } },
      user: { select: { fullName: true } },
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        select: { fromStatus: true, toStatus: true, remarks: true, createdAt: true },
      },
    },
  });
  if (!application) throw notFound(`No application found with number ${applicationNo}`);
  return application;
}

export async function deleteDraft(userId: string, id: string) {
  const application = await prisma.application.findUnique({ where: { id } });
  if (!application) throw notFound('Application not found');
  if (application.userId !== userId) throw forbidden('This application belongs to another user');
  if (application.status !== ApplicationStatus.DRAFT) {
    throw badRequest('Only DRAFT applications can be deleted');
  }
  await prisma.application.delete({ where: { id } });
  return { id, deleted: true };
}

/* ------------------------------- admin side ------------------------------- */

export async function adminList(query: ListQuery) {
  const where: Prisma.ApplicationWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    ...(query.schemeId ? { schemeId: query.schemeId } : {}),
    ...(query.search
      ? {
          OR: [
            { applicationNo: { contains: query.search, mode: 'insensitive' as const } },
            { user: { fullName: { contains: query.search, mode: 'insensitive' as const } } },
            { user: { email: { contains: query.search, mode: 'insensitive' as const } } },
          ],
        }
      : {}),
  };

  const [total, applications] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: {
        scheme: { select: { code: true, name: true, department: true } },
        user: { select: { id: true, fullName: true, email: true, mobile: true } },
      },
    }),
  ]);

  return {
    applications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function adminGet(id: string) {
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      ...detailInclude,
      user: { select: { id: true, fullName: true, email: true, mobile: true, profile: true } },
    },
  });
  if (!application) throw notFound('Application not found');
  return application;
}

export async function adminChangeStatus(adminId: string, id: string, input: StatusInput) {
  const application = await prisma.application.findUnique({
    where: { id },
    include: { scheme: { select: { name: true } } },
  });
  if (!application) throw notFound('Application not found');

  const allowed = ALLOWED_TRANSITIONS[application.status];
  if (!allowed.includes(input.status)) {
    throw badRequest(
      `Cannot move from ${application.status} to ${input.status}`,
      allowed.length ? { allowedNextStatuses: allowed } : { note: 'This status is final' },
    );
  }
  if (input.status === ApplicationStatus.REJECTED && !input.rejectionReason) {
    throw badRequest('rejectionReason is required when rejecting an application');
  }

  const now = new Date();
  const updated = await prisma.application.update({
    where: { id },
    data: {
      status: input.status,
      ...(input.remarks ? { remarks: input.remarks } : {}),
      ...(input.status === ApplicationStatus.REJECTED
        ? { rejectionReason: input.rejectionReason }
        : {}),
      ...(input.status === ApplicationStatus.APPROVED ? { approvedAt: now } : {}),
      ...(input.status === ApplicationStatus.PAID
        ? { paidAt: now, disbursedAmount: input.disbursedAmount ?? application.requestedAmount ?? 0 }
        : {}),
      statusHistory: {
        create: {
          fromStatus: application.status,
          toStatus: input.status,
          remarks: input.remarks ?? input.rejectionReason ?? `Status changed to ${input.status}`,
          changedById: adminId,
        },
      },
    },
    include: detailInclude,
  });

  const notificationType =
    input.status === ApplicationStatus.APPROVED
      ? 'APPLICATION_APPROVED'
      : input.status === ApplicationStatus.REJECTED
        ? 'APPLICATION_REJECTED'
        : 'STATUS_CHANGED';

  await notify(
    application.userId,
    notificationType,
    `Application ${updated.applicationNo}: ${input.status}`,
    input.status === ApplicationStatus.REJECTED
      ? `Your application for ${application.scheme.name} was rejected. Reason: ${input.rejectionReason}`
      : `Your application for ${application.scheme.name} is now ${input.status}.`,
  );

  return updated;
}

export async function adminAddRemark(adminId: string, id: string, remarks: string) {
  const application = await prisma.application.findUnique({ where: { id } });
  if (!application) throw notFound('Application not found');

  return prisma.application.update({
    where: { id },
    data: {
      remarks,
      statusHistory: {
        create: { fromStatus: application.status, toStatus: application.status, remarks, changedById: adminId },
      },
    },
    include: detailInclude,
  });
}

export async function adminStats() {
  const grouped = await prisma.application.groupBy({ by: ['status'], _count: { status: true } });
  const counts = Object.fromEntries(
    Object.values(ApplicationStatus).map((status) => [status, 0]),
  ) as Record<ApplicationStatus, number>;
  grouped.forEach((row) => {
    counts[row.status] = row._count.status;
  });

  const [totalApplications, totalCitizens, totalSchemes, openGrievances, disbursed] =
    await Promise.all([
      prisma.application.count(),
      prisma.user.count({ where: { role: 'CITIZEN' } }),
      prisma.scheme.count({ where: { isActive: true } }),
      prisma.grievance.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.application.aggregate({ _sum: { disbursedAmount: true } }),
    ]);

  return {
    totalApplications,
    totalCitizens,
    activeSchemes: totalSchemes,
    openGrievances,
    totalDisbursed: disbursed._sum.disbursedAmount ?? 0,
    statusCounts: counts,
  };
}
