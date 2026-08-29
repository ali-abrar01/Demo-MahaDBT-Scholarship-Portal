import { Router } from 'express';
import { Role } from '@prisma/client';
import * as citizenController from '../controllers/citizen.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createGrievanceSchema,
  idParamSchema,
  listGrievancesQuerySchema,
} from '../validators/common.schema';

const router = Router();

router.use(authenticate, authorize(Role.CITIZEN));

router.get('/dashboard', citizenController.dashboard);

router.get(
  '/grievances',
  validate(listGrievancesQuerySchema, 'query'),
  citizenController.listGrievances,
);
router.post('/grievances', validate(createGrievanceSchema), citizenController.createGrievance);
router.get('/grievances/:id', validate(idParamSchema, 'params'), citizenController.grievanceDetail);

router.get('/notifications', citizenController.listNotifications);
router.patch('/notifications/read-all', citizenController.markAllNotificationsRead);
router.patch(
  '/notifications/:id/read',
  validate(idParamSchema, 'params'),
  citizenController.markNotificationRead,
);

export default router;
