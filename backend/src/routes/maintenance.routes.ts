import { Router } from 'express';
import {
  listMaintenance,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  updateMaintenanceStatus,
} from '../controllers/maintenance.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { CreateMaintenanceSchema, UpdateMaintenanceSchema } from '../validators/maintenance.validator';

const router = Router();
router.use(authenticate);

router.get('/',           listMaintenance);
router.get('/:id',        getMaintenanceById);
router.post('/',          authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), validate(CreateMaintenanceSchema), createMaintenance);
router.put('/:id',        authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), validate(UpdateMaintenanceSchema), updateMaintenance);
router.patch('/:id',      authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), validate(UpdateMaintenanceSchema), updateMaintenance);
router.patch('/:id/status', authorize('ADMIN', 'ENGINEER', 'TECHNICIAN'), validate(UpdateMaintenanceSchema), updateMaintenanceStatus);

export default router;
