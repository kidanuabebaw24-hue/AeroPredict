import { Router } from 'express';
import { copilotQuery } from '../controllers/copilot.controller';
import { authenticate } from '../middleware/auth';
import { z } from 'zod';
import { validate } from '../middleware/validate';

const CopilotQuerySchema = z.object({
  aircraftId: z.string().min(1, 'aircraftId is required'),
  question: z.string().min(3, 'question must be at least 3 characters').max(1000),
});

const router = Router();
router.use(authenticate);

router.post('/query', validate(CopilotQuerySchema), copilotQuery);

export default router;
