import { Router } from 'express';
import { listAlerts, acknowledgeAlert, resolveAlert } from '../controllers/alert.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/',                       listAlerts);
router.patch('/:id/acknowledge',      acknowledgeAlert);
router.patch('/:id/resolve',          resolveAlert);

export default router;
