import { Router } from 'express';
import {
  listAircraft, getAircraft, addAircraft, editAircraft, removeAircraft,
  getAircraftHealth, getAircraftComponents, getAircraftTelemetry,
  getAircraftPredictions, getAircraftMaintenance,
} from '../controllers/aircraft.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { CreateAircraftSchema, UpdateAircraftSchema } from '../validators/aircraft.validator';

const router = Router();

router.use(authenticate);

router.get('/',            listAircraft);
router.get('/:id',         getAircraft);
router.post('/',           authorize('ADMIN', 'ENGINEER'), validate(CreateAircraftSchema), addAircraft);
router.put('/:id',         authorize('ADMIN', 'ENGINEER'), validate(UpdateAircraftSchema), editAircraft);
router.delete('/:id',      authorize('ADMIN'), removeAircraft);

router.get('/:id/health',       getAircraftHealth);
router.get('/:id/components',   getAircraftComponents);
router.get('/:id/telemetry',    getAircraftTelemetry);
router.get('/:id/predictions',  getAircraftPredictions);
router.get('/:id/maintenance',  getAircraftMaintenance);

export default router;
