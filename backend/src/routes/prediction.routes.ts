import { Router } from 'express';
import { listPredictions, getPredictionById, runManualPrediction } from '../controllers/prediction.controller';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/',               listPredictions);
router.get('/:id',            getPredictionById);
router.post('/run/:aircraftId', runManualPrediction);

export default router;
