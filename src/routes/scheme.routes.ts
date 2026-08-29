import { Router } from 'express';
import * as schemeController from '../controllers/scheme.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema, listSchemesQuerySchema } from '../validators/common.schema';

const router = Router();

// Scheme catalogue is public in the demo; eligibility needs a logged-in citizen.
router.get('/', validate(listSchemesQuerySchema, 'query'), schemeController.list);
router.get('/departments', schemeController.departments);
router.get('/eligible/me', authenticate, schemeController.eligible);
router.get('/:id', validate(idParamSchema, 'params'), schemeController.detail);

export default router;
