import { Router } from 'express';
import {
  listPredictions,
  getPredictionById,
  runManualPrediction,
  updatePredictionMaintenanceStatus,
} from '../controllers/prediction.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/',                        listPredictions);
router.get('/:id',                     getPredictionById);
router.post('/run/:aircraftId',        runManualPrediction);
router.patch('/:id/maintenance-status', authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), updatePredictionMaintenanceStatus);

export default router;
