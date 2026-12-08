import { Router } from 'express';
import {
  getSubdomainFilters,
  getSubdomainSummary,
  getSubdomainList,
} from '../controllers/subdomainController.js';

const router = Router();

router.get('/filters', getSubdomainFilters);
router.get('/summary', getSubdomainSummary);
router.get('/list', getSubdomainList);

export default router;
