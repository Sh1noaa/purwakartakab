import { Router } from 'express';
import {
  adminNoStoreHeaders,
  adminApiRateLimiter,
  csrfProtection,
  loginRateLimiter,
  requireAdminAuth,
} from '../middleware/adminSecurity.js';
import {
  loginAdmin,
  logoutAdmin,
  getAdminMe,
  getAdminSession,
  changeAdminPassword,
  getAuditLogs,
} from '../controllers/adminAuthController.js';
import {
  adminListOpd,
  adminCreateOpd,
  adminUpdateOpd,
  adminDeleteOpd,
  adminListSubdomains,
  adminCreateSubdomain,
  adminUpdateSubdomain,
  adminDeleteSubdomain,
  adminListKatalog,
  adminCreateKatalog,
  adminUpdateKatalog,
  adminDeleteKatalog,
  adminListDesa,
  adminCreateDesa,
  adminUpdateDesa,
  adminDeleteDesa,
  adminListTestimonials,
  adminDeleteTestimonial,
} from '../controllers/adminDataController.js';

const router = Router();

router.use(adminNoStoreHeaders);
router.use(adminApiRateLimiter);
router.use(csrfProtection);

// Auth endpoints
router.post('/auth/login', loginRateLimiter, loginAdmin);
router.post('/auth/logout', logoutAdmin);
router.get('/auth/session', getAdminSession);
router.get('/auth/me', requireAdminAuth, getAdminMe);
router.post('/auth/change-password', requireAdminAuth, changeAdminPassword);
router.get('/audit-logs', requireAdminAuth, getAuditLogs);

// OPD CRUD
router.get('/opd', requireAdminAuth, adminListOpd);
router.post('/opd', requireAdminAuth, adminCreateOpd);
router.put('/opd/:id', requireAdminAuth, adminUpdateOpd);
router.delete('/opd/:id', requireAdminAuth, adminDeleteOpd);

// Subdomains CRUD
router.get('/subdomains', requireAdminAuth, adminListSubdomains);
router.post('/subdomains', requireAdminAuth, adminCreateSubdomain);
router.put('/subdomains/:id', requireAdminAuth, adminUpdateSubdomain);
router.delete('/subdomains/:id', requireAdminAuth, adminDeleteSubdomain);

// Katalog Aplikasi CRUD
router.get('/katalog', requireAdminAuth, adminListKatalog);
router.post('/katalog', requireAdminAuth, adminCreateKatalog);
router.put('/katalog/:id', requireAdminAuth, adminUpdateKatalog);
router.delete('/katalog/:id', requireAdminAuth, adminDeleteKatalog);

// Domain Desa.id CRUD
router.get('/desa', requireAdminAuth, adminListDesa);
router.post('/desa', requireAdminAuth, adminCreateDesa);
router.put('/desa/:id', requireAdminAuth, adminUpdateDesa);
router.delete('/desa/:id', requireAdminAuth, adminDeleteDesa);

// Testimoni Pengunjung Publik
router.get('/testimonials', requireAdminAuth, adminListTestimonials);
router.delete('/testimonials/:id', requireAdminAuth, adminDeleteTestimonial);

export default router;
