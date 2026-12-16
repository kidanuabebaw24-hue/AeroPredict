import { Router } from 'express';
import { getReliabilityAnalytics } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/reliability', getReliabilityAnalytics);

export default router;
