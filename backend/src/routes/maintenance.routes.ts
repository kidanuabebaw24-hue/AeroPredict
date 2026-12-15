import { Router } from 'express';
import { listMaintenance, getMaintenanceById, createMaintenance, updateMaintenance } from '../controllers/maintenance.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/',        listMaintenance);
router.get('/:id',     getMaintenanceById);
router.post('/',       authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), createMaintenance);
router.put('/:id',     authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), updateMaintenance);

export default router;
