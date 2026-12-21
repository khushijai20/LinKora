import { Router } from 'express';
import { generate, list, remove } from '../controllers/utmController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/generate', generate);
router.get('/campaigns', list);
router.delete('/campaigns/:id', remove);

export default router;
