import { Router } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import * as applicationController from '../controllers/application.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  addDocumentSchema,
  applicationNoParamSchema,
  createApplicationSchema,
  idParamSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/common.schema';

const router = Router();
const documentIdParamSchema = z.object({ documentId: z.string().uuid('Invalid documentId') });

router.use(authenticate, authorize(Role.CITIZEN));

router.get('/', validate(listApplicationsQuerySchema, 'query'), applicationController.list);
router.post('/', validate(createApplicationSchema), applicationController.createDraft);

router.get(
  '/track/:applicationNo',
  validate(applicationNoParamSchema, 'params'),
  applicationController.track,
);

router.get('/:id', validate(idParamSchema, 'params'), applicationController.detail);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateApplicationSchema),
  applicationController.updateDraft,
);
router.delete('/:id', validate(idParamSchema, 'params'), applicationController.remove);
router.post('/:id/submit', validate(idParamSchema, 'params'), applicationController.submit);
router.get('/:id/timeline', validate(idParamSchema, 'params'), applicationController.timeline);

router.get('/:id/documents', validate(idParamSchema, 'params'), applicationController.listDocuments);
router.post(
  '/:id/documents',
  validate(idParamSchema, 'params'),
  validate(addDocumentSchema),
  applicationController.addDocument,
);
router.delete(
  '/documents/:documentId',
  validate(documentIdParamSchema, 'params'),
  applicationController.removeDocument,
);

export default router;
