import { Router } from 'express';
import {
  getKatalogFilters,
  getKatalogSummary,
  getKatalogList,
} from '../controllers/katalogController.js';

const router = Router();

router.get('/filters', getKatalogFilters);
router.get('/summary', getKatalogSummary);
router.get('/list', getKatalogList);

export default router;
