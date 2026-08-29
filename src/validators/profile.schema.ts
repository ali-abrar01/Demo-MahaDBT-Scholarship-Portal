import { z } from 'zod';
import { Category, Gender, Religion } from '@prisma/client';

const currentYear = new Date().getFullYear();

export const upsertProfileSchema = z.object({
  // personal
  firstName: z.string().min(2).max(50),
  middleName: z.string().max(50).optional().nullable(),
  lastName: z.string().min(1).max(50),
  dateOfBirth: z.coerce.date().max(new Date(), 'Date of birth must be in the past'),
  gender: z.nativeEnum(Gender),
  fatherName: z.string().max(100).optional().nullable(),
  motherName: z.string().max(100).optional().nullable(),

  // address
  addressLine: z.string().max(200).optional().nullable(),
  district: z.string().max(60).optional().nullable(),
  taluka: z.string().max(60).optional().nullable(),
  village: z.string().max(60).optional().nullable(),
  pincode: z
    .string()
    .regex(/^\d{6}$/, 'Pincode must be 6 digits')
    .optional()
    .nullable(),
  state: z.string().max(60).default('Maharashtra'),

  // social / economic
  category: z.nativeEnum(Category),
  religion: z.nativeEnum(Religion).default(Religion.HINDU),
  annualFamilyIncome: z.coerce.number().int().min(0).max(100_000_000),
  isMaharashtraDomicile: z.coerce.boolean().default(false),
  isDisabled: z.coerce.boolean().default(false),

  // education
  instituteName: z.string().max(150).optional().nullable(),
  instituteDistrict: z.string().max(60).optional().nullable(),
  courseName: z.string().max(150).optional().nullable(),
  courseYear: z.coerce.number().int().min(1).max(7).optional().nullable(),
  admissionYear: z.coerce.number().int().min(1990).max(currentYear + 1).optional().nullable(),
  previousPercentage: z.coerce.number().min(0).max(100).optional().nullable(),
  hostelResident: z.coerce.boolean().default(false),

  // demo bank details (dummy values only)
  bankName: z.string().max(100).optional().nullable(),
  bankAccountNumber: z
    .string()
    .regex(/^\d{9,18}$/, 'Demo account number must be 9-18 digits')
    .optional()
    .nullable(),
  bankIfsc: z
    .string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC format: ABCD0123456')
    .optional()
    .nullable(),
});

export const updateProfileSchema = upsertProfileSchema.partial();

export type UpsertProfileInput = z.infer<typeof upsertProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
