import { ApplicantProfile, Scheme } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { notFound } from '../utils/errors';

export interface EligibilityResult {
  schemeId: string;
  code: string;
  name: string;
  department: string;
  benefitAmount: number;
  academicYear: string;
  eligible: boolean;
  reasons: string[];
}

/**
 * Deterministic rule check - plain comparisons only, no scoring or AI.
 * Returns the list of reasons the applicant fails; empty list means eligible.
 */
export function checkEligibility(profile: ApplicantProfile, scheme: Scheme): string[] {
  const reasons: string[] = [];

  if (!scheme.isActive) reasons.push('Scheme is not active');

  if (profile.annualFamilyIncome > scheme.incomeLimit) {
    reasons.push(
      `Annual family income ₹${profile.annualFamilyIncome} exceeds the limit of ₹${scheme.incomeLimit}`,
    );
  }

  if (scheme.categories.length > 0 && !scheme.categories.includes(profile.category)) {
    reasons.push(`Category ${profile.category} is not covered (allowed: ${scheme.categories.join(', ')})`);
  }

  if (scheme.requiresDomicile && !profile.isMaharashtraDomicile) {
    reasons.push('Maharashtra domicile is required');
  }

  if (scheme.requiresDisability && !profile.isDisabled) {
    reasons.push('Scheme is restricted to applicants with a disability');
  }

  if (scheme.genderRestriction && profile.gender !== scheme.genderRestriction) {
    reasons.push(`Scheme is restricted to ${scheme.genderRestriction} applicants`);
  }

  if (scheme.minPercentage !== null) {
    if (profile.previousPercentage === null) {
      reasons.push('Previous year percentage is missing in your profile');
    } else if (profile.previousPercentage < scheme.minPercentage) {
      reasons.push(
        `Previous percentage ${profile.previousPercentage}% is below the required ${scheme.minPercentage}%`,
      );
    }
  }

  if (scheme.minCourseYear !== null || scheme.maxCourseYear !== null) {
    if (profile.courseYear === null) {
      reasons.push('Course year is missing in your profile');
    } else {
      if (scheme.minCourseYear !== null && profile.courseYear < scheme.minCourseYear) {
        reasons.push(`Applicable from course year ${scheme.minCourseYear}`);
      }
      if (scheme.maxCourseYear !== null && profile.courseYear > scheme.maxCourseYear) {
        reasons.push(`Applicable up to course year ${scheme.maxCourseYear}`);
      }
    }
  }

  if (!profile.instituteName) reasons.push('Institute details are missing in your profile');

  return reasons;
}

/** Eligibility for every scheme; `onlyEligible` filters to the matches. */
export async function evaluateForUser(userId: string, onlyEligible = true) {
  const profile = await prisma.applicantProfile.findUnique({ where: { userId } });
  if (!profile) throw notFound('Complete your profile first to check scheme eligibility');

  const schemes = await prisma.scheme.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });

  const results: EligibilityResult[] = schemes.map((scheme) => {
    const reasons = checkEligibility(profile, scheme);
    return {
      schemeId: scheme.id,
      code: scheme.code,
      name: scheme.name,
      department: scheme.department,
      benefitAmount: scheme.benefitAmount,
      academicYear: scheme.academicYear,
      eligible: reasons.length === 0,
      reasons,
    };
  });

  return {
    profileCompleteness: profile.profileCompleteness,
    totalSchemesChecked: results.length,
    eligibleCount: results.filter((r) => r.eligible).length,
    schemes: onlyEligible ? results.filter((r) => r.eligible) : results,
  };
}

export async function assertEligible(userId: string, schemeId: string) {
  const [profile, scheme] = await Promise.all([
    prisma.applicantProfile.findUnique({ where: { userId } }),
    prisma.scheme.findUnique({ where: { id: schemeId } }),
  ]);
  if (!profile) throw notFound('Complete your profile before applying');
  if (!scheme) throw notFound('Scheme not found');
  return { profile, scheme, reasons: checkEligibility(profile, scheme) };
}
