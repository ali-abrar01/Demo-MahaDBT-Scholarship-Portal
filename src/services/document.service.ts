import path from 'path';
import { z } from 'zod';
import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { badRequest, forbidden, notFound } from '../utils/errors';
import type { addDocumentSchema, verifyDocumentSchema } from '../validators/common.schema';

type AddInput = z.infer<typeof addDocumentSchema>;
type VerifyInput = z.infer<typeof verifyDocumentSchema>;

/**
 * Demo document handling: only metadata is stored. `filePath` points at a local
 * folder path - no real upload, virus scan or cloud storage in this demo.
 */
export async function addDocument(userId: string, applicationId: string, input: AddInput) {
  const application = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!application) throw notFound('Application not found');
  if (application.userId !== userId) throw forbidden('This application belongs to another user');
  if (application.status !== ApplicationStatus.DRAFT) {
    throw badRequest('Documents can only be attached while the application is a DRAFT');
  }

  const filePath =
    input.filePath ?? path.posix.join(env.uploadDir, applicationId, input.fileName);

  return prisma.document.create({
    data: {
      applicationId,
      type: input.type,
      fileName: input.fileName,
      filePath,
      mimeType: input.mimeType,
      sizeInBytes: input.sizeInBytes,
    },
  });
}

export async function listDocuments(userId: string, applicationId: string, isAdmin = false) {
  const application = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!application) throw notFound('Application not found');
  if (!isAdmin && application.userId !== userId) {
    throw forbidden('This application belongs to another user');
  }
  return prisma.document.findMany({
    where: { applicationId },
    orderBy: { createdAt: 'asc' },
  });
}

export async function deleteDocument(userId: string, documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { application: { select: { userId: true, status: true } } },
  });
  if (!document) throw notFound('Document not found');
  if (document.application.userId !== userId) throw forbidden('This document belongs to another user');
  if (document.application.status !== ApplicationStatus.DRAFT) {
    throw badRequest('Documents can only be removed while the application is a DRAFT');
  }
  await prisma.document.delete({ where: { id: documentId } });
  return { id: documentId, deleted: true };
}

export async function verifyDocument(documentId: string, input: VerifyInput) {
  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document) throw notFound('Document not found');

  return prisma.document.update({
    where: { id: documentId },
    data: {
      verificationStatus: input.verificationStatus,
      verificationRemarks: input.verificationRemarks,
    },
  });
}
