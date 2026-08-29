import { Router } from 'express';
import { Role } from '@prisma/client';
import * as profileController from '../controllers/profile.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateProfileSchema, upsertProfileSchema } from '../validators/profile.schema';

const router = Router();

router.use(authenticate, authorize(Role.CITIZEN, Role.ADMIN));

router.get('/', profileController.get);
router.put('/', validate(upsertProfileSchema), profileController.upsert);
router.patch('/', validate(updateProfileSchema), profileController.patch);
router.get('/completeness', profileController.completeness);

export default router;
