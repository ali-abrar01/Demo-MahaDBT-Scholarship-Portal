import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { signToken } from '../middleware/auth';
import { conflict, unauthorized } from '../utils/errors';
import type { LoginInput, RegisterInput } from '../validators/auth.schema';

const SALT_ROUNDS = 10;

const publicUser = {
  id: true,
  fullName: true,
  email: true,
  mobile: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { mobile: input.mobile }] },
    select: { email: true, mobile: true },
  });
  if (existing) {
    throw conflict(
      existing.email === input.email
        ? 'An account with this email already exists'
        : 'An account with this mobile number already exists',
    );
  }

  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      mobile: input.mobile,
      passwordHash: await bcrypt.hash(input.password, SALT_ROUNDS),
      role: Role.CITIZEN,
    },
    select: publicUser,
  });

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: 'GENERAL',
      title: 'Welcome to the MahaDBT demo portal',
      message: 'Complete your profile to see the scholarship schemes you are eligible for.',
    },
  });

  return { user, token: signToken(user.id, user.role) };
}

export async function login(input: LoginInput, expectedRole?: Role) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user || !user.isActive) throw unauthorized('Invalid email or password');

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) throw unauthorized('Invalid email or password');

  if (expectedRole && user.role !== expectedRole) {
    throw unauthorized(`This login is for ${expectedRole} accounts only`);
  }

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
    token: signToken(user.id, user.role),
  };
}

export async function currentUser(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { ...publicUser, profile: true },
  });
}
