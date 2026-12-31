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
  logoutAllSessions,
  getAdminMe,
  getAdminSession,
  changeAdminPassword,
  setupAdminTotp,
  enableAdminTotp,
  disableAdminTotp,
  getAuditLogs,
  registerAdmin,
  listAdminUsers,
  createAdminUser,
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
  adminListMaster,
  adminCreateMaster,
  adminUpdateMaster,
  adminDeleteMaster,
} from '../controllers/adminDataController.js';

import {
  adminListBackups,
  adminDownloadBackup,
} from '../controllers/adminBackupController.js';

const router = Router();

router.use(adminNoStoreHeaders);
router.use(adminApiRateLimiter);
router.use(csrfProtection);

// Auth endpoints
router.post('/auth/login', loginRateLimiter, loginAdmin);
router.post('/auth/register', loginRateLimiter, registerAdmin);
router.post('/auth/logout', logoutAdmin);
router.post('/auth/logout-all', requireAdminAuth, logoutAllSessions);
router.get('/auth/session', getAdminSession);
router.get('/auth/me', requireAdminAuth, getAdminMe);
router.post('/auth/change-password', requireAdminAuth, changeAdminPassword);
router.post('/auth/2fa/setup', requireAdminAuth, setupAdminTotp);
router.post('/auth/2fa/enable', requireAdminAuth, enableAdminTotp);
router.post('/auth/2fa/disable', requireAdminAuth, disableAdminTotp);
router.get('/admins', requireAdminAuth, listAdminUsers);
router.post('/admins', requireAdminAuth, createAdminUser);
router.get('/audit-logs', requireAdminAuth, getAuditLogs);
router.get('/backup/list', requireAdminAuth, adminListBackups);
router.post('/backup/download', requireAdminAuth, adminDownloadBackup);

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

// Data Master Instansi & Wilayah CRUD
router.get('/master', requireAdminAuth, adminListMaster);
router.post('/master', requireAdminAuth, adminCreateMaster);
router.put('/master/:id', requireAdminAuth, adminUpdateMaster);
router.delete('/master/:id', requireAdminAuth, adminDeleteMaster);

export default router;
