import { z } from 'zod';
import {
  ApplicationStatus,
  ApplicationType,
  Category,
  DocumentType,
  GrievanceStatus,
  VerificationStatus,
} from '@prisma/client';

const academicYear = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Academic year format: 2025-26');

export const listSchemesQuerySchema = z.object({
  department: z.string().max(120).optional(),
  category: z.nativeEnum(Category).optional(),
  academicYear: academicYear.optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  maxIncome: z.coerce.number().int().min(0).optional(),
  search: z.string().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createApplicationSchema = z.object({
  schemeId: z.string().uuid('schemeId must be a valid uuid'),
  academicYear,
  type: z.nativeEnum(ApplicationType).default(ApplicationType.FRESH),
});

export const updateApplicationSchema = z.object({
  instituteName: z.string().max(150).optional(),
  courseName: z.string().max(150).optional(),
  courseYear: z.coerce.number().int().min(1).max(7).optional(),
  requestedAmount: z.coerce.number().int().min(0).max(10_000_000).optional(),
  type: z.nativeEnum(ApplicationType).optional(),
});

export const listApplicationsQuerySchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  academicYear: academicYear.optional(),
  schemeId: z.string().uuid().optional(),
  search: z.string().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const changeStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  remarks: z.string().max(500).optional(),
  rejectionReason: z.string().max(500).optional(),
  disbursedAmount: z.coerce.number().int().min(0).optional(),
});

export const remarkSchema = z.object({
  remarks: z.string().min(1).max(500),
});

export const addDocumentSchema = z.object({
  type: z.nativeEnum(DocumentType),
  fileName: z.string().min(1).max(200),
  filePath: z.string().max(300).optional(),
  mimeType: z.string().max(100).default('application/pdf'),
  sizeInBytes: z.coerce.number().int().min(0).max(20_000_000).default(0),
});

export const verifyDocumentSchema = z.object({
  verificationStatus: z.nativeEnum(VerificationStatus),
  verificationRemarks: z.string().max(300).optional(),
});

export const createGrievanceSchema = z.object({
  applicationNo: z.string().max(40).optional(),
  category: z.string().min(2).max(60),
  subject: z.string().min(5).max(150),
  description: z.string().min(10).max(2000),
});

export const updateGrievanceSchema = z.object({
  status: z.nativeEnum(GrievanceStatus).optional(),
  response: z.string().max(2000).optional(),
});

export const listGrievancesQuerySchema = z.object({
  status: z.nativeEnum(GrievanceStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamSchema = z.object({ id: z.string().uuid('Invalid id') });
export const applicationNoParamSchema = z.object({ applicationNo: z.string().min(4).max(40) });
