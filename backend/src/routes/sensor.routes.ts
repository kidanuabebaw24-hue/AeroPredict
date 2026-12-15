import { Router } from 'express';
import { latestSensor, sensorHistory, sensorTrends } from '../controllers/sensor.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/latest/:aircraftId',   latestSensor);
router.get('/history/:aircraftId',  sensorHistory);
router.get('/:aircraftId/trends',   sensorTrends);

export default router;
