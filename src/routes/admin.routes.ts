import { Router } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import * as adminController from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  changeStatusSchema,
  idParamSchema,
  listApplicationsQuerySchema,
  listGrievancesQuerySchema,
  remarkSchema,
  updateGrievanceSchema,
  verifyDocumentSchema,
} from '../validators/common.schema';

const router = Router();
const documentIdParamSchema = z.object({ documentId: z.string().uuid('Invalid documentId') });

router.use(authenticate, authorize(Role.ADMIN));

router.get('/stats', adminController.stats);

router.get(
  '/applications',
  validate(listApplicationsQuerySchema, 'query'),
  adminController.listApplications,
);
router.get(
  '/applications/:id',
  validate(idParamSchema, 'params'),
  adminController.applicationDetail,
);
router.patch(
  '/applications/:id/status',
  validate(idParamSchema, 'params'),
  validate(changeStatusSchema),
  adminController.changeStatus,
);
router.post(
  '/applications/:id/remarks',
  validate(idParamSchema, 'params'),
  validate(remarkSchema),
  adminController.addRemark,
);
router.get(
  '/applications/:id/documents',
  validate(idParamSchema, 'params'),
  adminController.listDocuments,
);
router.patch(
  '/documents/:documentId/verify',
  validate(documentIdParamSchema, 'params'),
  validate(verifyDocumentSchema),
  adminController.verifyDocument,
);

router.get(
  '/grievances',
  validate(listGrievancesQuerySchema, 'query'),
  adminController.listGrievances,
);
router.get('/grievances/:id', validate(idParamSchema, 'params'), adminController.grievanceDetail);
router.patch(
  '/grievances/:id',
  validate(idParamSchema, 'params'),
  validate(updateGrievanceSchema),
  adminController.updateGrievance,
);

export default router;
