import { Router } from 'express';
import {
  startSim, stopSim, pauseSim, resumeSim,
  getSimStatus, getAllSimStatus, listSessions, changeScenario,
} from '../controllers/simulation.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { StartSimulationSchema } from '../validators/simulation.validator';

const router = Router();

router.use(authenticate);

router.post('/start',             validate(StartSimulationSchema), startSim);
router.post('/stop/:sessionId',   authorize('ADMIN', 'ENGINEER'), stopSim);
router.post('/pause/:sessionId',  pauseSim);
router.post('/resume/:sessionId', resumeSim);
router.get('/status',             getAllSimStatus);
router.get('/status/:sessionId',  getSimStatus);
router.get('/sessions',           listSessions);
router.post('/scenario',          validate(StartSimulationSchema), changeScenario);

export default router;
