import { Router } from 'express';
import { getMasterSummary, getMasterList } from '../controllers/masterController.js';

const router = Router();

router.get('/summary', getMasterSummary);
router.get('/list', getMasterList);

export default router;
