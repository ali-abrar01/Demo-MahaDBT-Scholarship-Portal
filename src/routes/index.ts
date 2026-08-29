import { Router } from 'express';
import authRoutes from './auth.routes';
import profileRoutes from './profile.routes';
import schemeRoutes from './scheme.routes';
import applicationRoutes from './application.routes';
import citizenRoutes from './citizen.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.get('/health', (_req, res) =>
  res.json({ success: true, message: 'MahaDBT demo backend is running', timestamp: new Date().toISOString() }),
);

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/schemes', schemeRoutes);
router.use('/applications', applicationRoutes);
router.use('/citizen', citizenRoutes);
router.use('/admin', adminRoutes);

export default router;
