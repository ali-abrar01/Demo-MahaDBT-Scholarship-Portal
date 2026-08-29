import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { checkEligibility } from './eligibility.service';
import { missingProfileFields } from './profile.service';

const PENDING_STATUSES: ApplicationStatus[] = [
  'SUBMITTED',
  'UNDER_SCRUTINY',
  'INSTITUTE_VERIFICATION',
  'DEPARTMENT_VERIFICATION',
  'PAYMENT_PENDING',
];

export async function citizenDashboard(userId: string) {
  const [profile, grouped, recentApplications, notifications, unreadCount, grievanceCount] =
    await Promise.all([
      prisma.applicantProfile.findUnique({ where: { userId } }),
      prisma.application.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),
      prisma.application.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          applicationNo: true,
          status: true,
          type: true,
          academicYear: true,
          submittedAt: true,
          updatedAt: true,
          scheme: { select: { code: true, name: true, department: true } },
        },
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.grievance.count({ where: { userId, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);

  const statusCounts = Object.fromEntries(
    Object.values(ApplicationStatus).map((status) => [status, 0]),
  ) as Record<ApplicationStatus, number>;
  grouped.forEach((row) => {
    statusCounts[row.status] = row._count.status;
  });

  const total = grouped.reduce((sum, row) => sum + row._count.status, 0);

  let eligibleSchemes: { schemeId: string; code: string; name: string; benefitAmount: number }[] = [];
  if (profile) {
    const schemes = await prisma.scheme.findMany({ where: { isActive: true } });
    eligibleSchemes = schemes
      .filter((scheme) => checkEligibility(profile, scheme).length === 0)
      .map((scheme) => ({
        schemeId: scheme.id,
        code: scheme.code,
        name: scheme.name,
        benefitAmount: scheme.benefitAmount,
      }));
  }

  return {
    profile: {
      profileCompleteness: profile?.profileCompleteness ?? 0,
      isComplete: (profile?.profileCompleteness ?? 0) === 100,
      missingFields: missingProfileFields(profile),
    },
    eligibleSchemes: {
      count: eligibleSchemes.length,
      schemes: eligibleSchemes,
    },
    applications: {
      total,
      draft: statusCounts.DRAFT,
      pending: PENDING_STATUSES.reduce((sum, status) => sum + statusCounts[status], 0),
      approved: statusCounts.APPROVED,
      rejected: statusCounts.REJECTED,
      paid: statusCounts.PAID,
      statusCounts,
    },
    recentApplications,
    grievances: { open: grievanceCount },
    notifications: { unreadCount, recent: notifications },
  };
}
