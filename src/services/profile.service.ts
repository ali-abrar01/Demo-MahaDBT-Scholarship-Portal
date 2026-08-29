import { ApplicantProfile, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { notFound } from '../utils/errors';
import type { UpdateProfileInput, UpsertProfileInput } from '../validators/profile.schema';

/** Fields that count towards profile completeness, grouped by portal section. */
const COMPLETENESS_FIELDS: (keyof ApplicantProfile)[] = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'gender',
  'fatherName',
  'motherName',
  'addressLine',
  'district',
  'taluka',
  'pincode',
  'category',
  'religion',
  'annualFamilyIncome',
  'isMaharashtraDomicile',
  'instituteName',
  'instituteDistrict',
  'courseName',
  'courseYear',
  'admissionYear',
  'previousPercentage',
  'bankName',
  'bankAccountNumber',
  'bankIfsc',
];

export function calculateCompleteness(profile: Partial<ApplicantProfile> | null): number {
  if (!profile) return 0;
  const filled = COMPLETENESS_FIELDS.filter((field) => {
    const value = profile[field];
    if (value === null || value === undefined || value === '') return false;
    if (field === 'annualFamilyIncome') return true; // 0 is a valid income
    if (typeof value === 'boolean') return true; // explicit false is still an answer
    return true;
  }).length;
  return Math.round((filled / COMPLETENESS_FIELDS.length) * 100);
}

export function missingProfileFields(profile: Partial<ApplicantProfile> | null): string[] {
  if (!profile) return COMPLETENESS_FIELDS.map(String);
  return COMPLETENESS_FIELDS.filter((field) => {
    const value = profile[field];
    return value === null || value === undefined || value === '';
  }).map(String);
}

export async function getProfile(userId: string) {
  const profile = await prisma.applicantProfile.findUnique({ where: { userId } });
  if (!profile) throw notFound('Profile not created yet. Use PUT /api/profile to create it.');
  return { ...profile, missingFields: missingProfileFields(profile) };
}

export async function upsertProfile(userId: string, input: UpsertProfileInput) {
  const data = { ...input } as Prisma.ApplicantProfileUncheckedCreateInput;
  const profileCompleteness = calculateCompleteness({ ...input } as Partial<ApplicantProfile>);

  const profile = await prisma.applicantProfile.upsert({
    where: { userId },
    create: { ...data, userId, profileCompleteness },
    update: { ...data, profileCompleteness },
  });

  return { ...profile, missingFields: missingProfileFields(profile) };
}

export async function patchProfile(userId: string, input: UpdateProfileInput) {
  const existing = await prisma.applicantProfile.findUnique({ where: { userId } });
  if (!existing) throw notFound('Profile not created yet. Use PUT /api/profile to create it.');

  const merged = { ...existing, ...input } as ApplicantProfile;
  const profile = await prisma.applicantProfile.update({
    where: { userId },
    data: {
      ...(input as Prisma.ApplicantProfileUpdateInput),
      profileCompleteness: calculateCompleteness(merged),
    },
  });

  return { ...profile, missingFields: missingProfileFields(profile) };
}

export async function getCompleteness(userId: string) {
  const profile = await prisma.applicantProfile.findUnique({ where: { userId } });
  return {
    profileCompleteness: profile?.profileCompleteness ?? 0,
    isComplete: (profile?.profileCompleteness ?? 0) === 100,
    missingFields: missingProfileFields(profile),
  };
}
