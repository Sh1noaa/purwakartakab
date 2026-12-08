import { Router } from 'express';
import {
  getDesaFilters,
  getDesaSummary,
  getDesaList,
} from '../controllers/desaController.js';

const router = Router();

router.get('/filters', getDesaFilters);
router.get('/summary', getDesaSummary);
router.get('/list', getDesaList);

export default router;
