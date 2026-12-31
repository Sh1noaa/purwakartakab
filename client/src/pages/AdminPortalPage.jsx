import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { adminApi } from '../services/api.js';
import { toReadableName } from '../utils/format.js';
import { getOpdLogo, getPuskesmasLogo, DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';
import CustomSelect from '../components/CustomSelect.jsx';
import AdminAuthStage from '../components/AdminAuthStage.jsx';
import { NavIcon } from '../components/AdminNavIcons.jsx';
import '../styles/admin.css';

function formatByteSize(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

const NAV_ITEMS = [
  { id: 'master', label: 'Data Master', unit: 'instansi', tone: 'blue' },
  { id: 'subdomains', label: 'Subdomain', unit: 'domain', tone: 'sky' },
  { id: 'opd', label: 'Instansi OPD', unit: 'OPD', tone: 'indigo' },
  { id: 'katalog', label: 'Aplikasi', unit: 'layanan', tone: 'teal' },
  { id: 'desa', label: 'Desa.id', unit: 'desa', tone: 'green' },
  { id: 'backup', label: 'Backup DB', unit: 'arsip', tone: 'blue' },
  { id: 'security', label: 'Keamanan', unit: 'log', tone: 'slate' },
];

const QUICK_ACCESS_IDS = ['master', 'subdomains', 'katalog', 'desa'];

const QUICK_ACCESS_LOGOS = {
  master: [
    '/assets/logo-dinas/purwakarta.png',
    '/assets/logo-dinas/bpbd.png',
    '/assets/logo-dinas/disdik.png',
    '/assets/logo-puskesmas/jatiluhur.png',
  ],
  subdomains: [
    '/assets/logo-diskominfo-mark.png',
    '/assets/logo-dinas/bapenda.jpg',
    '/assets/logo-dinas/bkad.jpg',
    '/assets/logo-dinas/dinkes.jpg',
  ],
  katalog: [
    '/assets/logo-dinas/bapperida.jpg',
    '/assets/logo-dinas/disdukcapil.jpg',
    '/assets/logo-dinas/dishub.jpg',
    '/assets/logo-dinas/dputr.jpg',
  ],
  desa: [
    '/assets/logo-purwakarta-hd.png',
    '/assets/logo-dinas/dpmd.jpg',
    '/assets/logo-dinas/dlh.jpg',
  ],
};

const OPD_CATEGORIES = [
  'DINAS',
  'BADAN',
  'SEKRETARIAT',
  'INSPEKTORAT',
  'KECAMATAN',
  'SATPOL_PP',
  'RSUD',
  'LAINNYA',
];

const MASTER_JENIS_LIST = ['OPD', 'Kecamatan', 'Kelurahan', 'Desa', 'Puskesmas'];
const MASTER_SUB_JENIS_LIST = [
  'Dinas',
  'Badan',
  'Sekretariat',
  'Inspektorat',
  'RSUD',
  'Satpol PP',
  'Kecamatan',
  'Kelurahan',
  'Desa',
  'Puskesmas',
];

const EMPTY_MASTER = {
  urutan: '',
  namaInstansi: '',
  singkatan: '',
  jenis: 'OPD',
  subJenis: 'Dinas',
  domain: '',
};

const EMPTY_OPD = {
  namaOpd: '',
  singkatan: '',
  kategori: 'DINAS',
  alamatKantor: '',
  picNama: '',
  picJabatan: '',
  picKontak: '',
  picEmail: '',
};

const EMPTY_SUBDOMAIN = {
  opdId: '',
  domainName: '',
  keterangan: 'APLIKASI',
  status: 'Aktif',
  deskripsi: '',
  catatan: '',
  picNama: '',
  picJabatan: '',
  picKontak: '',
  picEmail: '',
};

const EMPTY_KATALOG = {
  opdId: '',
  namaAplikasi: '',
  url: '',
  layanan: 'Layanan Publik',
  status: 'Aktif',
  serverIp: '',
  lokasiServer: 'Diskominfo',
  deskripsi: '',
  catatan: '',
  picNama: '',
  picJabatan: '',
  picKontak: '',
  picEmail: '',
};

const EMPTY_DESA = {
  kecamatan: '',
  namaDesa: '',
  domainDesa: '',
  status: 'Aktif',
  keterangan: 'WEBSITE DESA',
  catatan: '',
  picNama: '',
  picJabatan: '',
  picKontak: '',
  picEmail: '',
};

export default function AdminPortalPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [admin, setAdmin] = useState(null);

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requireTotp, setRequireTotp] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Workspace navigation & dropdown states
  const [activeTab, setActiveTab] = useState('master');
  const [securitySubTab, setSecuritySubTab] = useState('access'); // 'access' | 'admins' | 'logs'
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState(null);
  const [toast, setToast] = useState({ type: '', text: '' });

  // Datasets
  const [masterRows, setMasterRows] = useState([]);
  const [opdRows, setOpdRows] = useState([]);
  const [subRows, setSubRows] = useState([]);
  const [katRows, setKatRows] = useState([]);
  const [desaRows, setDesaRows] = useState([]);
  const [auditRows, setAuditRows] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [newAdminForm, setNewAdminForm] = useState({ namaLengkap: '', username: '', password: '' });
  const [newAdminBusy, setNewAdminBusy] = useState(false);
  const [backupInfo, setBackupInfo] = useState({
    schedule: 'Per 3 hari · 02:00',
    cron: '0 2 */3 * *',
    retentionDays: 30,
    files: [],
  });
  const [backupDownloading, setBackupDownloading] = useState('');
  const [loadingTab, setLoadingTab] = useState(false);

  // Search filters & pagination
  const [searchText, setSearchText] = useState('');
  const [subOpdFilter, setSubOpdFilter] = useState('');
  const [masterJenisFilter, setMasterJenisFilter] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const PAGE_SIZE = 25;

  // Editor state
  const [editorMode, setEditorMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState({});
  const [saving, setSaving] = useState(false);

  // Security password & 2FA state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [totpSetup, setTotpSetup] = useState(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [totpDisablePw, setTotpDisablePw] = useState('');
  const [totpBusy, setTotpBusy] = useState(false);

  const headerMenuRef = useRef(null);
  const mobileNavRef = useRef(null);
  const initialLoadedAdminRef = useRef(null);

  // Meta noindex selama di halaman admin
  useEffect(() => {
    document.title = 'Portal Kelola Internal - Diskominfo Purwakarta';
    let meta = document.querySelector('meta[name="robots"]');
    let created = false;
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
      created = true;
    }
    const prevContent = meta.getAttribute('content');
    meta.setAttribute('content', 'noindex, nofollow, noarchive');
    return () => {
      if (created) meta.remove();
      else if (prevContent !== null) meta.setAttribute('content', prevContent);
      else meta.removeAttribute('content');
    };
  }, []);

  // Tutup dropdown saat klik luar atau tekan Escape
  useEffect(() => {
    const onDocClick = (e) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target)) {
        setHeaderMenuOpen(false);
      }
      if (mobileNavRef.current && !mobileNavRef.current.contains(e.target)) {
        setMobileNavOpen(false);
      }
      if (!e.target.closest?.('.adm-row-menu-wrap')) {
        setOpenRowMenuId(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setHeaderMenuOpen(false);
        setMobileNavOpen(false);
        setOpenRowMenuId(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Cek sesi aktif
  useEffect(() => {
    const controller = new AbortController();
    adminApi
      .session(controller.signal)
      .then((res) => {
        if (res?.authenticated && res?.admin) setAdmin(res.admin);
        else setAdmin(null);
      })
      .catch(() => {
        setAdmin(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingAuth(false);
      });
    return () => controller.abort();
  }, []);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast.text) return;
    const t = setTimeout(() => setToast({ type: '', text: '' }), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const loadAllCountsAndTab = useCallback(
    async (
      tab = activeTab,
      q = searchText,
      opdFilter = subOpdFilter,
      loadAllTabs = false,
      jenisFilter = masterJenisFilter
    ) => {
      if (!admin) return;
      setLoadingTab(true);
      try {
        if (loadAllTabs) {
          const [masterRes, opdRes, subRes, katRes, desaRes, backupRes] = await Promise.all([
            adminApi.listMaster('', ''),
            adminApi.listOpd(''),
            adminApi.listSubdomains('', ''),
            adminApi.listKatalog(''),
            adminApi.listDesa(''),
            adminApi.listBackups().catch(() => null),
          ]);
          setMasterRows(masterRes.rows || []);
          setOpdRows(opdRes.rows || []);
          setSubRows(subRes.rows || []);
          setKatRows(katRes.rows || []);
          setDesaRows(desaRes.rows || []);
          if (backupRes) {
            setBackupInfo({
              schedule: backupRes.schedule || 'Per 3 hari · 02:00',
              cron: backupRes.cron || '0 2 */3 * *',
              retentionDays: backupRes.retentionDays || 30,
              files: backupRes.files || [],
            });
          }
          return;
        }

        const opdRes = await adminApi.listOpd(tab === 'opd' ? q : '');
        setOpdRows(opdRes.rows || []);

        if (tab === 'master') {
          const res = await adminApi.listMaster(q, jenisFilter);
          setMasterRows(res.rows || []);
        } else if (tab === 'subdomains') {
          const res = await adminApi.listSubdomains(q, opdFilter);
          setSubRows(res.rows || []);
        } else if (tab === 'katalog') {
          const res = await adminApi.listKatalog(q);
          setKatRows(res.rows || []);
        } else if (tab === 'desa') {
          const res = await adminApi.listDesa(q);
          setDesaRows(res.rows || []);
        } else if (tab === 'security') {
          const [auditRes, adminsRes] = await Promise.all([
            adminApi.getAuditLogs(50),
            admin.role === 'superadmin'
              ? adminApi.listAdmins().catch(() => ({ rows: [] }))
              : Promise.resolve({ rows: [] }),
          ]);
          setAuditRows(auditRes.rows || []);
          setAdminUsers(adminsRes.rows || []);
        } else if (tab === 'backup') {
          const res = await adminApi.listBackups();
          setBackupInfo({
            schedule: res.schedule || 'Per 3 hari · 02:00',
            cron: res.cron || '0 2 */3 * *',
            retentionDays: res.retentionDays || 30,
            files: res.files || [],
          });
        }
      } catch (err) {
        if (err.status === 401) {
          setAdmin(null);
          setLoginError('Sesi berakhir. Silakan masuk kembali.');
        } else {
          showToast('error', err.message || 'Gagal memuat data.');
        }
      } finally {
        setLoadingTab(false);
      }
    },
    [admin, activeTab, searchText, subOpdFilter, masterJenisFilter, showToast]
  );

  useEffect(() => {
    if (!admin) {
      initialLoadedAdminRef.current = null;
      return;
    }
    setPage(1);
    setConfirmDeleteId(null);
    setOpenRowMenuId(null);

    if (initialLoadedAdminRef.current !== admin.id) {
      initialLoadedAdminRef.current = admin.id;
      loadAllCountsAndTab(activeTab, '', '', true, '');
      return;
    }

    const t = setTimeout(() => {
      loadAllCountsAndTab(activeTab, searchText, subOpdFilter, false, masterJenisFilter);
    }, 180);
    return () => clearTimeout(t);
  }, [admin, activeTab, searchText, subOpdFilter, masterJenisFilter, loadAllCountsAndTab]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await adminApi.login(username.trim(), password, requireTotp ? totpCode.trim() : '');
      setAdmin(res.admin);
      setPassword('');
      setTotpCode('');
      setRequireTotp(false);
    } catch (err) {
      if (err.requireTotp) setRequireTotp(true);
      setLoginError(err.message || 'Gagal login.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    setHeaderMenuOpen(false);
    try {
      await adminApi.logout();
    } catch {
      // ignore
    }
    setAdmin(null);
    setEditorMode(null);
    setEditingId(null);
  };

  const handleLogoutAll = async () => {
    try {
      await adminApi.logoutAll();
    } catch {
      // ignore
    }
    setAdmin(null);
    setEditorMode(null);
    setEditingId(null);
    setTotpSetup(null);
  };

  const handleSetupTotp = async () => {
    setTotpBusy(true);
    try {
      const res = await adminApi.setupTotp();
      setTotpSetup({ secret: res.secret, otpauthUrl: res.otpauthUrl });
      setTotpVerifyCode('');
    } catch (err) {
      showToast('error', err.message || 'Gagal membuat kunci 2FA.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleEnableTotp = async (e) => {
    e.preventDefault();
    setTotpBusy(true);
    try {
      const res = await adminApi.enableTotp(totpVerifyCode.trim());
      setAdmin((prev) => (prev ? { ...prev, totpEnabled: true } : prev));
      setTotpSetup(null);
      setTotpVerifyCode('');
      showToast('success', res?.message || '2FA aktif.');
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal mengaktifkan 2FA.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleDisableTotp = async (e) => {
    e.preventDefault();
    setTotpBusy(true);
    try {
      const res = await adminApi.disableTotp(totpDisablePw);
      setAdmin((prev) => (prev ? { ...prev, totpEnabled: false } : prev));
      setTotpDisablePw('');
      showToast('success', res?.message || '2FA dinonaktifkan.');
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal menonaktifkan 2FA.');
    } finally {
      setTotpBusy(false);
    }
  };

  const handleDownloadBackup = async (filename = '', format = 'gz') => {
    const key = filename || `__live_${format}__`;
    setBackupDownloading(key);
    try {
      const result = await adminApi.downloadBackup(filename, format);
      showToast('success', `Backup ${result.filename} (${formatByteSize(result.size)}) diunduh.`);
    } catch (err) {
      if (err.status === 401) {
        setAdmin(null);
        setLoginError('Sesi berakhir. Silakan masuk kembali.');
      } else {
        showToast('error', err.message || 'Gagal mengunduh backup.');
      }
    } finally {
      setBackupDownloading('');
    }
  };

  const handleCreateAdminUser = async (e) => {
    e.preventDefault();
    setNewAdminBusy(true);
    try {
      const res = await adminApi.createAdmin({
        namaLengkap: newAdminForm.namaLengkap.trim(),
        username: newAdminForm.username.trim(),
        password: newAdminForm.password,
      });
      showToast('success', res?.message || 'Akun admin ditambahkan.');
      setNewAdminForm({ namaLengkap: '', username: '', password: '' });
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal menambahkan akun admin.');
    } finally {
      setNewAdminBusy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('error', 'Konfirmasi password baru tidak cocok.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await adminApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
      showToast('success', res?.message || 'Password diperbarui.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal memperbarui password.');
    } finally {
      setPwBusy(false);
    }
  };

  const switchTab = (nextTab) => {
    setActiveTab(nextTab);
    setMobileNavOpen(false);
    setOpenRowMenuId(null);
    setSearchText('');
    setSubOpdFilter('');
    setMasterJenisFilter('');
    setEditorMode(null);
    setEditingId(null);
    setConfirmDeleteId(null);
    setPage(1);
  };

  const openCreateForm = () => {
    if (activeTab === 'backup') {
      handleDownloadBackup('', 'gz');
      return;
    }
    if (activeTab === 'security') {
      setSecuritySubTab(admin?.role === 'superadmin' ? 'admins' : 'access');
      return;
    }
    setEditorMode('create');
    setEditingId(null);
    if (activeTab === 'master') setFormState({ ...EMPTY_MASTER });
    else if (activeTab === 'opd') setFormState({ ...EMPTY_OPD });
    else if (activeTab === 'subdomains') setFormState({ ...EMPTY_SUBDOMAIN, opdId: opdRows[0]?.id || '' });
    else if (activeTab === 'katalog') {
      setFormState({ ...EMPTY_KATALOG, opdId: opdRows[0]?.id || '', namaAplikasi: opdRows[0]?.namaOpd || '' });
    } else if (activeTab === 'desa') setFormState({ ...EMPTY_DESA });
  };

  const openEditForm = (row) => {
    setOpenRowMenuId(null);
    setConfirmDeleteId(null);
    setEditorMode('edit');
    setEditingId(row.id);
    if (activeTab === 'master') {
      setFormState({
        urutan: row.urutan ?? '',
        namaInstansi: row.namaInstansi || '',
        singkatan: row.singkatan || '',
        jenis: row.jenis || 'OPD',
        subJenis: row.subJenis || 'Dinas',
        domain: row.domain || '',
      });
    } else if (activeTab === 'opd') {
      setFormState({
        namaOpd: row.namaOpd || '',
        singkatan: row.singkatan || '',
        kategori: row.kategori || 'DINAS',
        alamatKantor: row.alamatKantor || '',
        picNama: row.picNama || '',
        picJabatan: row.picJabatan || '',
        picKontak: row.picKontak || '',
        picEmail: row.picEmail || '',
      });
    } else if (activeTab === 'subdomains') {
      setFormState({
        opdId: row.opdId || '',
        domainName: row.domainName || '',
        keterangan: row.keterangan || 'APLIKASI',
        status: row.status || 'Aktif',
        deskripsi: row.deskripsi || '',
        catatan: row.catatan || '',
        picNama: row.picNama || '',
        picJabatan: row.picJabatan || '',
        picKontak: row.picKontak || '',
        picEmail: row.picEmail || '',
      });
    } else if (activeTab === 'katalog') {
      setFormState({
        opdId: row.opdId || '',
        namaAplikasi: row.namaAplikasi || '',
        url: row.url || '',
        layanan: row.layanan || 'Layanan Publik',
        status: row.status || 'Aktif',
        serverIp: row.serverIp || '',
        lokasiServer: row.lokasiServer || 'Diskominfo',
        deskripsi: row.deskripsi || '',
        catatan: row.catatan || '',
        picNama: row.picNama || '',
        picJabatan: row.picJabatan || '',
        picKontak: row.picKontak || '',
        picEmail: row.picEmail || '',
      });
    } else if (activeTab === 'desa') {
      setFormState({
        kecamatan: row.kecamatan || '',
        namaDesa: row.namaDesa || '',
        domainDesa: row.domainDesa || '',
        status: row.status || 'Aktif',
        keterangan: row.keterangan || 'WEBSITE DESA',
        catatan: row.catatan || '',
        picNama: row.picNama || '',
        picJabatan: row.picJabatan || '',
        picKontak: row.picKontak || '',
        picEmail: row.picEmail || '',
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let res;
      if (activeTab === 'master') {
        res = editorMode === 'create'
          ? await adminApi.createMaster(formState)
          : await adminApi.updateMaster(editingId, formState);
      } else if (activeTab === 'opd') {
        res = editorMode === 'create'
          ? await adminApi.createOpd(formState)
          : await adminApi.updateOpd(editingId, formState);
      } else if (activeTab === 'subdomains') {
        res = editorMode === 'create'
          ? await adminApi.createSubdomain(formState)
          : await adminApi.updateSubdomain(editingId, formState);
      } else if (activeTab === 'katalog') {
        res = editorMode === 'create'
          ? await adminApi.createKatalog(formState)
          : await adminApi.updateKatalog(editingId, formState);
      } else if (activeTab === 'desa') {
        res = editorMode === 'create'
          ? await adminApi.createDesa(formState)
          : await adminApi.updateDesa(editingId, formState);
      }
      showToast('success', res?.message || 'Data tersimpan.');
      setEditorMode(null);
      setEditingId(null);
      await loadAllCountsAndTab(activeTab, searchText, subOpdFilter);
    } catch (err) {
      showToast('error', err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (row) => {
    setDeletingId(row.id);
    try {
      let res;
      if (activeTab === 'master') res = await adminApi.deleteMaster(row.id);
      else if (activeTab === 'opd') res = await adminApi.deleteOpd(row.id);
      else if (activeTab === 'subdomains') res = await adminApi.deleteSubdomain(row.id);
      else if (activeTab === 'katalog') res = await adminApi.deleteKatalog(row.id);
      else if (activeTab === 'desa') res = await adminApi.deleteDesa(row.id);
      showToast('success', res?.message || 'Data dihapus.');
      setConfirmDeleteId(null);
      setOpenRowMenuId(null);
      await loadAllCountsAndTab(activeTab, searchText, subOpdFilter);
    } catch (err) {
      showToast('error', err.message || 'Gagal menghapus data.');
    } finally {
      setDeletingId(null);
    }
  };

  const setField = (key, val) => setFormState((prev) => ({ ...prev, [key]: val }));

  const countsMap = useMemo(
    () => ({
      master: masterRows.length,
      subdomains: subRows.length,
      opd: opdRows.length,
      katalog: katRows.length,
      desa: desaRows.length,
      backup: backupInfo.files.length,
      security: auditRows.length,
    }),
    [masterRows.length, subRows.length, opdRows.length, katRows.length, desaRows.length, backupInfo.files.length, auditRows.length]
  );

  const totalEntries = masterRows.length + subRows.length + opdRows.length + katRows.length + desaRows.length;
  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const isDataTab = activeTab !== 'backup' && activeTab !== 'security';

  const opdSelectOptions = useMemo(
    () =>
      opdRows.map((o) => ({
        value: o.id,
        label: toReadableName(o.namaOpd),
        badge: o.singkatan || undefined,
      })),
    [opdRows]
  );

  const opdFilterOptions = useMemo(
    () => [{ value: '', label: 'Semua OPD' }, ...opdSelectOptions],
    [opdSelectOptions]
  );

  const opdOptionalOptions = useMemo(
    () => [{ value: '', label: 'Isi manual' }, ...opdSelectOptions],
    [opdSelectOptions]
  );

  const opdCategoryOptions = useMemo(
    () => OPD_CATEGORIES.map((c) => ({ value: c, label: toReadableName(c.replace(/_/g, ' ')) })),
    []
  );

  const masterJenisOptions = useMemo(() => MASTER_JENIS_LIST.map((j) => ({ value: j, label: j })), []);
  const masterJenisFilterOptions = useMemo(
    () => [{ value: '', label: 'Semua Jenis' }, ...masterJenisOptions],
    [masterJenisOptions]
  );
  const masterSubJenisOptions = useMemo(() => MASTER_SUB_JENIS_LIST.map((s) => ({ value: s, label: s })), []);

  const subdomainTypeOptions = useMemo(
    () => [
      { value: 'WEBSITE', label: 'Website Utama', dotColor: '#24A46B' },
      { value: 'APLIKASI', label: 'Aplikasi', dotColor: '#1D63ED' },
    ],
    []
  );

  const layananOptions = useMemo(
    () => [
      { value: 'Layanan Publik', label: 'Layanan Publik', dotColor: '#24A46B' },
      { value: 'Layanan Administrasi', label: 'Layanan Administrasi', dotColor: '#E29D26' },
    ],
    []
  );

  const lokasiServerOptions = useMemo(
    () => [
      { value: 'Diskominfo', label: 'Diskominfo', dotColor: '#1D63ED' },
      { value: 'Luar Diskominfo', label: 'Luar Diskominfo', dotColor: '#0B90B8' },
    ],
    []
  );

  const securitySubOptions = useMemo(() => {
    const base = [{ value: 'access', label: 'Password & 2FA' }];
    if (admin?.role === 'superadmin') base.push({ value: 'admins', label: 'Akun Admin' });
    base.push({ value: 'logs', label: 'Audit Log' });
    return base;
  }, [admin?.role]);

  const currentList =
    activeTab === 'master'
      ? masterRows
      : activeTab === 'opd'
      ? opdRows
      : activeTab === 'subdomains'
      ? subRows
      : activeTab === 'katalog'
      ? katRows
      : activeTab === 'desa'
      ? desaRows
      : [];

  const totalPages = Math.max(1, Math.ceil(currentList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedRows = currentList.slice(startIdx, startIdx + PAGE_SIZE);

  const opdById = useMemo(() => {
    const map = new Map();
    opdRows.forEach((o) => map.set(o.id, o));
    return map;
  }, [opdRows]);

  // Normalisasi item untuk tampilan list bersih dengan logo resmi dinas / puskesmas / desa.id
  const normalizedRows = useMemo(
    () =>
      pagedRows.map((r) => {
        if (activeTab === 'master') {
          const isPuskesmas = String(r.jenis || '').toLowerCase() === 'puskesmas' ||
            String(r.namaInstansi || '').toLowerCase().includes('puskesmas');
          const logo = isPuskesmas
            ? getPuskesmasLogo(r.namaInstansi, r.domain)
            : r.jenis === 'OPD'
            ? getOpdLogo(r.singkatan, r.namaInstansi)
            : DEFAULT_DINAS_LOGO;
          return {
            raw: r,
            id: r.id,
            title: r.namaInstansi,
            sub: r.singkatan || r.domain || `Urutan ${r.urutan || '-'}`,
            col2: r.jenis,
            col3: r.subJenis || '-',
            logo,
            tone: 'blue',
          };
        }
        if (activeTab === 'opd') {
          return {
            raw: r,
            id: r.id,
            title: toReadableName(r.namaOpd),
            sub: r.singkatan || r.kategori,
            col2: r.picNama || '-',
            col3: `${r.totalSubdomain || 0} web`,
            logo: getOpdLogo(r.singkatan, r.namaOpd),
            tone: 'indigo',
          };
        }
        if (activeTab === 'subdomains') {
          const linkedOpd = opdById.get(r.opdId);
          const isPkm = String(r.domainName || '').toLowerCase().includes('pkm') ||
            String(r.namaOpd || '').toLowerCase().includes('puskesmas');
          const logo = isPkm
            ? getPuskesmasLogo(r.namaOpd, r.domainName)
            : getOpdLogo(linkedOpd?.singkatan || r.singkatan, r.namaOpd || linkedOpd?.namaOpd);
          return {
            raw: r,
            id: r.id,
            title: r.domainName,
            sub: toReadableName(r.namaOpd),
            col2: r.keterangan === 'WEBSITE' ? 'Website' : 'Aplikasi',
            col3: r.picNama || r.opdPicNama || '-',
            logo,
            mono: true,
            tone: r.keterangan === 'WEBSITE' ? 'green' : 'sky',
          };
        }
        if (activeTab === 'katalog') {
          const linkedOpd = opdById.get(r.opdId);
          const logo = getOpdLogo(linkedOpd?.singkatan, r.namaAplikasi || linkedOpd?.namaOpd);
          return {
            raw: r,
            id: r.id,
            title: r.url,
            sub: toReadableName(r.namaAplikasi),
            col2: r.layanan === 'Layanan Publik' ? 'Publik' : 'Administrasi',
            col3: r.lokasiServer || '-',
            logo,
            mono: true,
            tone: 'teal',
          };
        }
        return {
          raw: r,
          id: r.id,
          title: r.domainDesa,
          sub: `${toReadableName(r.namaDesa)} · ${toReadableName(r.kecamatan)}`,
          col2: toReadableName(r.kecamatan),
          col3: r.picNama || '-',
          logo: DEFAULT_DINAS_LOGO,
          mono: true,
          tone: 'green',
        };
      }),
    [pagedRows, activeTab, opdById]
  );

  const tableColumns =
    activeTab === 'master'
      ? ['INSTANSI', 'JENIS', 'SUB-UNIT']
      : activeTab === 'opd'
      ? ['NAMA OPD', 'PIC', 'TOTAL WEB']
      : activeTab === 'subdomains'
      ? ['DOMAIN', 'TIPE', 'PIC']
      : activeTab === 'katalog'
      ? ['URL APLIKASI', 'SEKTOR', 'SERVER']
      : ['DOMAIN DESA', 'KECAMATAN', 'PIC'];

  const renderRowMenu = (rawRow) => {
    const isMenuOpen = openRowMenuId === rawRow.id;
    const isConfirming = confirmDeleteId === rawRow.id;
    return (
      <div className="adm-row-menu-wrap">
        <button
          type="button"
          className={`adm-row-dots-btn ${isMenuOpen ? 'is-open' : ''}`}
          aria-label="Opsi baris"
          aria-expanded={isMenuOpen}
          onClick={() => {
            setConfirmDeleteId(null);
            setOpenRowMenuId((prev) => (prev === rawRow.id ? null : rawRow.id));
          }}
        >
          <NavIcon name="dots" size={18} />
        </button>

        {isMenuOpen && (
          <div className="adm-popover-menu" role="menu">
            {isConfirming ? (
              <>
                <button
                  type="button"
                  className="adm-pop-item is-danger"
                  disabled={deletingId === rawRow.id}
                  onClick={() => handleDeleteRow(rawRow)}
                >
                  <NavIcon name="trash" size={15} />
                  {deletingId === rawRow.id ? 'Menghapus...' : 'Konfirmasi Hapus'}
                </button>
                <button
                  type="button"
                  className="adm-pop-item"
                  onClick={() => setConfirmDeleteId(null)}
                >
                  Batal
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="adm-pop-item"
                  role="menuitem"
                  onClick={() => openEditForm(rawRow)}
                >
                  <NavIcon name="edit" size={15} />
                  Edit Data
                </button>
                <button
                  type="button"
                  className="adm-pop-item is-danger"
                  role="menuitem"
                  onClick={() => setConfirmDeleteId(rawRow.id)}
                >
                  <NavIcon name="trash" size={15} />
                  Hapus
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  if (checkingAuth) {
    return (
      <div className="adm-auth-shell">
        <div className="adm-auth-stage">
          <div className="adm-auth-body">
            <div className="adm-auth-card adm-auth-checking">Memeriksa sesi...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <AdminAuthStage
        username={username}
        setUsername={setUsername}
        password={password}
        setPassword={setPassword}
        totpCode={totpCode}
        setTotpCode={setTotpCode}
        requireTotp={requireTotp}
        showPw={showPw}
        setShowPw={setShowPw}
        loginBusy={loginBusy}
        loginError={loginError}
        onLoginSubmit={handleLogin}
      />
    );
  }

  const avatarInitial = (admin.namaLengkap || admin.username || 'A').trim().charAt(0).toUpperCase();
  const shortDisplayName = (admin.username || 'Admin').split('@')[0];

  const primaryCtaLabel =
    activeTab === 'backup'
      ? backupDownloading
        ? 'Menyiapkan...'
        : 'Unduh Backup'
      : activeTab === 'security'
      ? admin.role === 'superadmin'
        ? '+ Tambah Admin'
        : 'Ganti Password'
      : '+ Tambah Data';

  return (
    <div className="adm-drive-shell">
      <div className="adm-drive-window">
        {/* TOP HEADER BAR (Clean Drive-style) */}
        <header className="adm-drive-header">
          <div className="adm-drive-brand">
            <span className="adm-drive-logo-box">
              <img src="/assets/logo-diskominfo-mark.png" alt="Diskominfo" />
            </span>
            <span className="adm-drive-brand-name">Diskominfo</span>
          </div>

          <div className="adm-drive-search-wrap">
            {isDataTab ? (
              <div className="adm-drive-search">
                <span className="adm-drive-search-ico">
                  <NavIcon name="search" size={16} />
                </span>
                <input
                  type="search"
                  className="adm-drive-search-input"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={`Cari ${activeNavMeta.label.toLowerCase()}...`}
                  aria-label="Cari data"
                />
              </div>
            ) : (
              <div className="adm-drive-search-hint">
                {activeTab === 'backup'
                  ? `Backup otomatis · ${backupInfo.schedule}`
                  : 'Pengaturan keamanan & riwayat akses'}
              </div>
            )}
          </div>

          <div className="adm-drive-header-right">
            <button
              type="button"
              className="adm-hdr-icon-btn adm-desktop-only"
              onClick={() => loadAllCountsAndTab(activeTab, searchText, subOpdFilter)}
              disabled={loadingTab}
              title="Muat ulang data"
              aria-label="Muat ulang data"
            >
              <NavIcon name="refresh" size={17} />
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="adm-hdr-icon-btn adm-desktop-only"
              title="Website Publik"
              aria-label="Website Publik"
            >
              <NavIcon name="external" size={17} />
            </a>

            <button
              type="button"
              className="adm-mobile-add-btn adm-mobile-only"
              onClick={openCreateForm}
              title={primaryCtaLabel}
              aria-label={primaryCtaLabel}
            >
              <NavIcon name={activeTab === 'backup' ? 'backup' : 'plus'} size={18} />
            </button>

            <div className="adm-hdr-user-group" ref={headerMenuRef}>
              <span className="adm-hdr-username adm-desktop-only">{shortDisplayName}</span>
              <button
                type="button"
                className="adm-hdr-avatar"
                onClick={() => setHeaderMenuOpen((v) => !v)}
                aria-label="Menu akun"
                aria-expanded={headerMenuOpen}
              >
                {avatarInitial}
              </button>
              <button
                type="button"
                className="adm-hdr-icon-btn"
                onClick={() => setHeaderMenuOpen((v) => !v)}
                aria-label="Menu opsi"
                aria-expanded={headerMenuOpen}
              >
                <NavIcon name="menu" size={18} />
              </button>

              {headerMenuOpen && (
                <div className="adm-popover-menu is-header-menu" role="menu">
                  <div className="adm-pop-head">
                    <strong>{admin.namaLengkap}</strong>
                    <span>{admin.username}</span>
                  </div>
                  <button
                    type="button"
                    className="adm-pop-item"
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      loadAllCountsAndTab(activeTab, searchText, subOpdFilter);
                    }}
                  >
                    <NavIcon name="refresh" size={15} />
                    Muat Ulang Data
                  </button>
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-pop-item"
                    onClick={() => setHeaderMenuOpen(false)}
                  >
                    <NavIcon name="external" size={15} />
                    Website Publik
                  </a>
                  <button
                    type="button"
                    className="adm-pop-item is-danger"
                    onClick={handleLogout}
                  >
                    <NavIcon name="logout" size={15} />
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* WORKSPACE BODY (Curved Blue Sidebar + Pure White Main Area) */}
        <div className="adm-drive-body">
          {/* Desktop Curved Blue Sidebar */}
          <aside className="adm-drive-sidebar" aria-label="Navigasi Admin">
            <div className="adm-sidebar-top">
              <button
                type="button"
                className="adm-drive-cta"
                disabled={activeTab === 'backup' && Boolean(backupDownloading)}
                onClick={openCreateForm}
              >
                {primaryCtaLabel}
              </button>

              <nav className="adm-drive-nav">
                {NAV_ITEMS.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`adm-drive-nav-item ${active ? 'is-active' : ''}`}
                      onClick={() => switchTab(item.id)}
                    >
                      <span className="adm-nav-ico">
                        <NavIcon name={item.id} size={17} />
                      </span>
                      <span className="adm-nav-label">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Summary Panel (Drive "Storage Details" style) */}
            <div className="adm-sidebar-stats">
              <div className="adm-sidebar-stats-title">RINGKASAN DATA</div>

              <div className="adm-stat-block">
                <div className="adm-stat-row">
                  <span>Total Entri</span>
                  <strong>{totalEntries}</strong>
                </div>
                <div className="adm-stat-bar">
                  <span style={{ width: `${Math.min(100, Math.max(18, Math.round((totalEntries / 500) * 100)))}%` }} />
                </div>
              </div>

              <div className="adm-stat-block">
                <div className="adm-stat-row">
                  <span>Backup Cron</span>
                  <strong>3 Hari</strong>
                </div>
                <div className="adm-stat-bar">
                  <span style={{ width: backupInfo.files.length > 0 ? '82%' : '35%' }} />
                </div>
              </div>

              <button type="button" className="adm-sidebar-logout" onClick={handleLogout}>
                <span>Keluar Panel</span>
                <NavIcon name="logout" size={14} />
              </button>
            </div>
          </aside>

          {/* Main Spacious Content Area */}
          <main className="adm-drive-main">
            {/* Mobile Section Dropdown (NO horizontal swipe tabs!) */}
            <div className="adm-mobile-controls adm-mobile-only">
              <div className="adm-mobile-dd" ref={mobileNavRef}>
                <button
                  type="button"
                  className={`adm-mobile-dd-trigger ${mobileNavOpen ? 'is-open' : ''}`}
                  onClick={() => setMobileNavOpen((v) => !v)}
                  aria-expanded={mobileNavOpen}
                >
                  <span className="adm-mobile-dd-left">
                    <span className={`adm-sq-ico is-${activeNavMeta.tone}`}>
                      <NavIcon name={activeNavMeta.id} size={16} />
                    </span>
                    <span className="adm-mobile-dd-label">{activeNavMeta.label}</span>
                    {isDataTab && (
                      <span className="adm-mobile-dd-count">{countsMap[activeTab] || 0}</span>
                    )}
                  </span>
                  <span className={`adm-dd-chev ${mobileNavOpen ? 'is-open' : ''}`}>
                    <NavIcon name="chevron" size={16} />
                  </span>
                </button>

                {mobileNavOpen && (
                  <div className="adm-mobile-dd-menu" role="menu">
                    {NAV_ITEMS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        className={`adm-mobile-dd-item ${activeTab === item.id ? 'is-active' : ''}`}
                        onClick={() => switchTab(item.id)}
                      >
                        <span className="adm-mobile-dd-item-left">
                          <NavIcon name={item.id} size={16} />
                          <span>{item.label}</span>
                        </span>
                        {item.id !== 'backup' && item.id !== 'security' && (
                          <span className="adm-mobile-dd-badge">{countsMap[item.id] || 0}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isDataTab && (
                <div className="adm-drive-search is-mobile-search">
                  <span className="adm-drive-search-ico">
                    <NavIcon name="search" size={16} />
                  </span>
                  <input
                    type="search"
                    className="adm-drive-search-input"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={`Cari ${activeNavMeta.label.toLowerCase()}...`}
                    aria-label="Cari data"
                  />
                </div>
              )}
            </div>

            {toast.text && (
              <div className={`adm-alert ${toast.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
                {toast.text}
              </div>
            )}

            {/* Section Title Row */}
            <div className="adm-drive-titlebar">
              <div className="adm-drive-title-group">
                <h1 className="adm-drive-title">{activeNavMeta.label}</h1>
                {isDataTab && (
                  <span className="adm-drive-count-chip">{currentList.length}</span>
                )}
              </div>

              <div className="adm-drive-filters">
                {activeTab === 'master' && (
                  <CustomSelect
                    className="adm-compact-select"
                    value={masterJenisFilter}
                    onChange={(val) => setMasterJenisFilter(val)}
                    options={masterJenisFilterOptions}
                    placeholder="Semua Jenis"
                  />
                )}
                {activeTab === 'subdomains' && (
                  <CustomSelect
                    className="adm-compact-select"
                    value={subOpdFilter}
                    onChange={(val) => setSubOpdFilter(val)}
                    options={opdFilterOptions}
                    placeholder="Semua OPD"
                    searchable={true}
                    searchPlaceholder="Cari OPD..."
                  />
                )}
                {activeTab === 'security' && (
                  <CustomSelect
                    className="adm-compact-select"
                    value={securitySubTab}
                    onChange={(val) => setSecuritySubTab(val)}
                    options={securitySubOptions}
                    placeholder="Pilih bagian"
                  />
                )}
              </div>
            </div>

            {/* DATA WORKSPACE */}
            {isDataTab && (
              <>
                {/* QUICK ACCESS Folder Cards (Desktop only — zero mobile horizontal drag!) */}
                {!editorMode && (
                  <section className="adm-quick-section adm-desktop-only" aria-label="Akses Cepat">
                    <div className="adm-micro-heading">AKSES CEPAT</div>
                    <div className="adm-folder-grid">
                      {QUICK_ACCESS_IDS.map((id) => {
                        const meta = NAV_ITEMS.find((n) => n.id === id);
                        const isActive = activeTab === id;
                        const logos = QUICK_ACCESS_LOGOS[id] || [];
                        return (
                          <button
                            key={id}
                            type="button"
                            className={`adm-folder-card ${isActive ? 'is-active' : ''}`}
                            onClick={() => switchTab(id)}
                          >
                            <div className="adm-folder-top">
                              <div className="adm-folder-logos" aria-hidden="true">
                                {logos.map((src, idx) => (
                                  <span key={`${id}-${idx}`} className="adm-folder-logo-dot">
                                    <img src={src} alt="" loading="lazy" />
                                  </span>
                                ))}
                              </div>
                              <span className="adm-folder-count">{countsMap[id] || 0}</span>
                            </div>
                            <div className="adm-folder-meta">
                              <span className="adm-folder-kicker">DIREKTORI</span>
                              <strong className="adm-folder-name">{meta.label}</strong>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Inline Editor Form (Create / Edit) */}
                {editorMode && (
                  <form className="adm-editor-box" onSubmit={handleSaveForm}>
                    <div className="adm-editor-head">
                      <h2 className="adm-editor-title">
                        {editorMode === 'create' ? 'Tambah' : 'Edit'} {activeNavMeta.label}
                      </h2>
                      <button
                        type="button"
                        className="inline-detail-close"
                        onClick={() => { setEditorMode(null); setEditingId(null); }}
                        aria-label="Tutup form"
                      >
                        ×
                      </button>
                    </div>

                    {activeTab === 'master' && (
                      <div className="adm-grid-3">
                        <div className="adm-field adm-span-2">
                          <label>Nama Instansi *</label>
                          <input
                            className="adm-input"
                            required
                            value={formState.namaInstansi || ''}
                            onChange={(e) => setField('namaInstansi', e.target.value)}
                            placeholder="Dinas Komunikasi dan Informatika"
                          />
                        </div>
                        <div className="adm-field">
                          <label>Singkatan</label>
                          <input
                            className="adm-input"
                            value={formState.singkatan || ''}
                            onChange={(e) => setField('singkatan', e.target.value)}
                            placeholder="DISKOMINFO"
                          />
                        </div>
                        <div className="adm-field">
                          <label>Jenis *</label>
                          <CustomSelect
                            value={formState.jenis || 'OPD'}
                            onChange={(val) =>
                              setFormState((prev) => ({
                                ...prev,
                                jenis: val,
                                subJenis: val === 'OPD' ? prev.subJenis || 'Dinas' : val,
                              }))
                            }
                            options={masterJenisOptions}
                          />
                        </div>
                        <div className="adm-field">
                          <label>Sub-Unit</label>
                          <CustomSelect
                            value={formState.subJenis || 'Dinas'}
                            onChange={(val) => setField('subJenis', val)}
                            options={masterSubJenisOptions}
                          />
                        </div>
                        <div className="adm-field">
                          <label>No. Urut</label>
                          <input
                            type="number"
                            min="0"
                            className="adm-input"
                            value={formState.urutan ?? ''}
                            onChange={(e) => setField('urutan', e.target.value)}
                            placeholder="Otomatis"
                          />
                        </div>
                        <div className="adm-field adm-span-full">
                          <label>Domain</label>
                          <input
                            className="adm-input"
                            value={formState.domain || ''}
                            onChange={(e) => setField('domain', e.target.value)}
                            placeholder="contoh.purwakartakab.go.id"
                          />
                        </div>
                      </div>
                    )}

                    {activeTab === 'opd' && (
                      <div className="adm-grid-3">
                        <div className="adm-field">
                          <label>Nama OPD *</label>
                          <input
                            className="adm-input"
                            required
                            value={formState.namaOpd || ''}
                            onChange={(e) => setField('namaOpd', e.target.value)}
                          />
                        </div>
                        <div className="adm-field">
                          <label>Singkatan</label>
                          <input
                            className="adm-input"
                            value={formState.singkatan || ''}
                            onChange={(e) => setField('singkatan', e.target.value)}
                          />
                        </div>
                        <div className="adm-field">
                          <label>Kategori</label>
                          <CustomSelect
                            value={formState.kategori || 'DINAS'}
                            onChange={(val) => setField('kategori', val)}
                            options={opdCategoryOptions}
                          />
                        </div>
                        <div className="adm-field adm-span-full">
                          <label>Alamat Kantor</label>
                          <input
                            className="adm-input"
                            value={formState.alamatKantor || ''}
                            onChange={(e) => setField('alamatKantor', e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    {activeTab === 'subdomains' && (
                      <>
                        <div className="adm-grid-3">
                          <div className="adm-field adm-span-2">
                            <label>OPD *</label>
                            <CustomSelect
                              required={true}
                              value={formState.opdId || ''}
                              onChange={(val) => setField('opdId', Number(val))}
                              options={opdSelectOptions}
                              placeholder="Pilih OPD..."
                              searchable={true}
                              searchPlaceholder="Cari OPD..."
                            />
                          </div>
                          <div className="adm-field">
                            <label>Tipe *</label>
                            <CustomSelect
                              value={formState.keterangan || 'APLIKASI'}
                              onChange={(val) => setField('keterangan', val)}
                              options={subdomainTypeOptions}
                            />
                          </div>
                        </div>
                        <div className="adm-grid-2">
                          <div className="adm-field">
                            <label>Alamat Domain *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.domainName || ''}
                              onChange={(e) => setField('domainName', e.target.value)}
                              placeholder="contoh.purwakartakab.go.id"
                            />
                          </div>
                          <div className="adm-field">
                            <label>Nama Layanan</label>
                            <input
                              className="adm-input"
                              value={formState.catatan || ''}
                              onChange={(e) => setField('catatan', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="adm-field">
                          <label>Deskripsi</label>
                          <textarea
                            className="adm-textarea"
                            value={formState.deskripsi || ''}
                            onChange={(e) => setField('deskripsi', e.target.value)}
                          />
                        </div>
                      </>
                    )}

                    {activeTab === 'katalog' && (
                      <>
                        <div className="adm-grid-3">
                          <div className="adm-field">
                            <label>Tautkan OPD</label>
                            <CustomSelect
                              value={formState.opdId || ''}
                              onChange={(val) => {
                                const nextId = val ? Number(val) : '';
                                const found = opdRows.find((o) => o.id === nextId);
                                setFormState((prev) => ({
                                  ...prev,
                                  opdId: nextId,
                                  namaAplikasi: found ? found.namaOpd : prev.namaAplikasi,
                                }));
                              }}
                              options={opdOptionalOptions}
                              searchable={true}
                              searchPlaceholder="Cari OPD..."
                            />
                          </div>
                          <div className="adm-field">
                            <label>Instansi *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.namaAplikasi || ''}
                              onChange={(e) => setField('namaAplikasi', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>URL Aplikasi *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.url || ''}
                              onChange={(e) => setField('url', e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="adm-grid-3">
                          <div className="adm-field">
                            <label>Sektor</label>
                            <CustomSelect
                              value={formState.layanan || 'Layanan Publik'}
                              onChange={(val) => setField('layanan', val)}
                              options={layananOptions}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Server IP</label>
                            <input
                              className="adm-input"
                              value={formState.serverIp || ''}
                              onChange={(e) => setField('serverIp', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Lokasi Server</label>
                            <CustomSelect
                              value={formState.lokasiServer || 'Diskominfo'}
                              onChange={(val) => setField('lokasiServer', val)}
                              options={lokasiServerOptions}
                            />
                          </div>
                        </div>
                        <div className="adm-grid-2">
                          <div className="adm-field">
                            <label>Deskripsi</label>
                            <input
                              className="adm-input"
                              value={formState.deskripsi || ''}
                              onChange={(e) => setField('deskripsi', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Catatan</label>
                            <input
                              className="adm-input"
                              value={formState.catatan || ''}
                              onChange={(e) => setField('catatan', e.target.value)}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {activeTab === 'desa' && (
                      <>
                        <div className="adm-grid-3">
                          <div className="adm-field">
                            <label>Kecamatan *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.kecamatan || ''}
                              onChange={(e) => setField('kecamatan', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Nama Desa *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.namaDesa || ''}
                              onChange={(e) => setField('namaDesa', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Domain Desa.id *</label>
                            <input
                              className="adm-input"
                              required
                              value={formState.domainDesa || ''}
                              onChange={(e) => setField('domainDesa', e.target.value)}
                              placeholder="namadesa.desa.id"
                            />
                          </div>
                        </div>
                        <div className="adm-grid-2">
                          <div className="adm-field">
                            <label>Keterangan</label>
                            <input
                              className="adm-input"
                              value={formState.keterangan || ''}
                              onChange={(e) => setField('keterangan', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Catatan</label>
                            <input
                              className="adm-input"
                              value={formState.catatan || ''}
                              onChange={(e) => setField('catatan', e.target.value)}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {activeTab !== 'master' && (
                      <>
                        <div className="adm-section-divider">PIC (Opsional)</div>
                        <div className="adm-grid-4">
                          <div className="adm-field">
                            <label>Nama PIC</label>
                            <input
                              className="adm-input"
                              value={formState.picNama || ''}
                              onChange={(e) => setField('picNama', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Jabatan</label>
                            <input
                              className="adm-input"
                              value={formState.picJabatan || ''}
                              onChange={(e) => setField('picJabatan', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Kontak / WA</label>
                            <input
                              className="adm-input"
                              value={formState.picKontak || ''}
                              onChange={(e) => setField('picKontak', e.target.value)}
                            />
                          </div>
                          <div className="adm-field">
                            <label>Email</label>
                            <input
                              className="adm-input"
                              type="email"
                              value={formState.picEmail || ''}
                              onChange={(e) => setField('picEmail', e.target.value)}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div className="adm-editor-actions">
                      <button
                        type="button"
                        className="btn-soft btn-sm"
                        onClick={() => { setEditorMode(null); setEditingId(null); }}
                      >
                        Batal
                      </button>
                      <button type="submit" className="btn-pill-dark btn-sm" disabled={saving}>
                        {saving ? 'Menyimpan...' : 'Simpan'}
                      </button>
                    </div>
                  </form>
                )}

                {/* AIRY DRIVE-STYLE LIST */}
                <section className="adm-list-section">
                  <div className="adm-list-head">
                    <span className="adm-micro-heading">DAFTAR DATA</span>
                    {currentList.length > 0 && (
                      <span className="adm-list-range">
                        {startIdx + 1}–{Math.min(startIdx + pagedRows.length, currentList.length)} dari {currentList.length}
                      </span>
                    )}
                  </div>

                  {loadingTab ? (
                    <div className="adm-empty-state">Memuat data...</div>
                  ) : normalizedRows.length === 0 ? (
                    <div className="adm-empty-state">Data tidak ditemukan.</div>
                  ) : (
                    <>
                      {/* Desktop Airy Rows */}
                      <div className="adm-drive-list-head adm-desktop-only">
                        <span>{tableColumns[0]}</span>
                        <span>{tableColumns[1]}</span>
                        <span>{tableColumns[2]}</span>
                        <span className="adm-text-right">AKSI</span>
                      </div>

                      <div className="adm-drive-rows">
                        {normalizedRows.map((item) => (
                          <div key={item.id} className="adm-drive-row">
                            <div className="adm-row-primary">
                              <span className="adm-row-logo-box">
                                <img
                                  src={item.logo || DEFAULT_DINAS_LOGO}
                                  alt=""
                                  loading="lazy"
                                  onError={(e) => {
                                    if (e.currentTarget.src !== `${window.location.origin}${DEFAULT_DINAS_LOGO}`) {
                                      e.currentTarget.src = DEFAULT_DINAS_LOGO;
                                    }
                                  }}
                                />
                              </span>
                              <div className="adm-row-texts">
                                <strong className={`adm-row-title ${item.mono ? 'tbl-mono' : ''}`}>
                                  {item.title}
                                </strong>
                                <span className="adm-row-sub">{item.sub}</span>
                              </div>
                            </div>

                            <div className="adm-row-col adm-desktop-only">
                              <span className="adm-row-tag">{item.col2}</span>
                            </div>

                            <div className="adm-row-col adm-desktop-only adm-row-muted">
                              {item.col3}
                            </div>

                            <div className="adm-row-end">
                              {renderRowMenu(item.raw)}
                            </div>
                          </div>
                        ))}
                      </div>

                      {totalPages > 1 && (
                        <div className="adm-drive-pager">
                          <span className="adm-list-range">
                            Hal {safePage} / {totalPages}
                          </span>
                          <div className="tbl-pager">
                            <button
                              type="button"
                              className="tbl-page-btn"
                              disabled={safePage <= 1}
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              aria-label="Sebelumnya"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              className="tbl-page-btn"
                              disabled={safePage >= totalPages}
                              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                              aria-label="Berikutnya"
                            >
                              ›
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </>
            )}

            {/* BACKUP DB TAB (Clean & Concise) */}
            {activeTab === 'backup' && (
              <section className="adm-panel-grid">
                <article className="adm-clean-card">
                  <div className="adm-micro-heading">SNAPSHOT LIVE</div>
                  <div className="adm-backup-meta">
                    <div className="adm-backup-row">
                      <span className="adm-backup-label">Jadwal Cron</span>
                      <strong>{backupInfo.schedule}</strong>
                    </div>
                    <div className="adm-backup-row">
                      <span className="adm-backup-label">Retensi</span>
                      <strong>{backupInfo.retentionDays} hari</strong>
                    </div>
                  </div>

                  <div className="adm-backup-actions">
                    <button
                      type="button"
                      className="btn-pill-dark btn-sm"
                      disabled={Boolean(backupDownloading)}
                      onClick={() => handleDownloadBackup('', 'gz')}
                    >
                      {backupDownloading === '__live_gz__' ? 'Menyiapkan...' : 'Unduh .sql.gz'}
                    </button>
                    <button
                      type="button"
                      className="btn-soft btn-sm"
                      disabled={Boolean(backupDownloading)}
                      onClick={() => handleDownloadBackup('', 'sql')}
                    >
                      {backupDownloading === '__live_sql__' ? 'Menyiapkan...' : 'Unduh .sql'}
                    </button>
                  </div>
                </article>

                <article className="adm-clean-card">
                  <div className="adm-micro-heading">ARSIP SERVER</div>
                  {backupInfo.files.length === 0 ? (
                    <div className="adm-empty-state">Belum ada arsip terjadwal di server.</div>
                  ) : (
                    <div className="adm-simple-list">
                      {backupInfo.files.map((file) => {
                        const isCorrupt = file.isValid === false || Number(file.sizeBytes || 0) < 64;
                        return (
                          <div key={file.name} className="adm-simple-item">
                            <div className="adm-row-texts">
                              <strong className="adm-row-title tbl-mono">{file.name}</strong>
                              <span className="adm-row-sub">
                                {isCorrupt ? 'Arsip rusak' : formatByteSize(file.sizeBytes)} ·{' '}
                                {file.modifiedAt ? new Date(file.modifiedAt).toLocaleDateString('id-ID') : '-'}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="btn-soft btn-sm"
                              disabled={isCorrupt || Boolean(backupDownloading)}
                              onClick={() => handleDownloadBackup(file.name)}
                            >
                              {backupDownloading === file.name ? '...' : isCorrupt ? 'Rusak' : 'Unduh'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              </section>
            )}

            {/* SECURITY TAB (Clean Sub-Views via Dropdown) */}
            {activeTab === 'security' && (
              <>
                {securitySubTab === 'access' && (
                  <section className="adm-panel-grid">
                    <article className="adm-clean-card">
                      <div className="adm-micro-heading">GANTI PASSWORD</div>
                      <form className="adm-form" onSubmit={handleChangePassword}>
                        <div className="adm-field">
                          <label>Password Saat Ini</label>
                          <input
                            type="password"
                            className="adm-input"
                            autoComplete="current-password"
                            required
                            value={pwForm.currentPassword}
                            onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                          />
                        </div>
                        <div className="adm-field">
                          <label>Password Baru</label>
                          <input
                            type="password"
                            className="adm-input"
                            autoComplete="new-password"
                            required
                            value={pwForm.newPassword}
                            onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                          />
                        </div>
                        <div className="adm-field">
                          <label>Ulangi Password Baru</label>
                          <input
                            type="password"
                            className="adm-input"
                            autoComplete="new-password"
                            required
                            value={pwForm.confirmPassword}
                            onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                          />
                        </div>
                        <button type="submit" className="btn-pill-dark btn-sm" disabled={pwBusy}>
                          {pwBusy ? 'Menyimpan...' : 'Simpan Password'}
                        </button>
                      </form>
                    </article>

                    <article className="adm-clean-card">
                      <div className="adm-micro-heading">2FA &amp; SESI</div>
                      <div className="adm-sec-stack">
                        <div className="adm-sec-row">
                          <span className="adm-sec-status">
                            2FA:{' '}
                            <strong className={admin.totpEnabled ? 'is-on' : 'is-off'}>
                              {admin.totpEnabled ? 'Aktif' : 'Nonaktif'}
                            </strong>
                          </span>
                          {!admin.totpEnabled && !totpSetup && (
                            <button type="button" className="btn-soft btn-sm" disabled={totpBusy} onClick={handleSetupTotp}>
                              Aktifkan 2FA
                            </button>
                          )}
                        </div>

                        {totpSetup && !admin.totpEnabled && (
                          <form className="adm-form adm-totp-box" onSubmit={handleEnableTotp}>
                            <div className="adm-field">
                              <label>Secret Key</label>
                              <input className="adm-input tbl-mono" readOnly value={totpSetup.secret} />
                            </div>
                            <div className="adm-field">
                              <label>Kode 6 Digit</label>
                              <input
                                className="adm-input"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                value={totpVerifyCode}
                                onChange={(e) => setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="000000"
                              />
                            </div>
                            <div className="adm-totp-actions">
                              <button type="submit" className="btn-pill-dark btn-sm" disabled={totpBusy}>
                                Verifikasi
                              </button>
                              <button type="button" className="btn-soft btn-sm" onClick={() => setTotpSetup(null)}>
                                Batal
                              </button>
                            </div>
                          </form>
                        )}

                        {admin.totpEnabled && (
                          <form className="adm-inline-form" onSubmit={handleDisableTotp}>
                            <div className="adm-field">
                              <label>Password untuk Nonaktifkan 2FA</label>
                              <input
                                type="password"
                                className="adm-input"
                                autoComplete="current-password"
                                required
                                value={totpDisablePw}
                                onChange={(e) => setTotpDisablePw(e.target.value)}
                              />
                            </div>
                            <button type="submit" className="adm-btn-danger" disabled={totpBusy}>
                              Nonaktifkan
                            </button>
                          </form>
                        )}

                        <div className="adm-session-bar">
                          <span className="adm-session-hint">Cabut sesi semua perangkat</span>
                          <button type="button" className="adm-btn-danger" onClick={handleLogoutAll}>
                            Keluar Semua
                          </button>
                        </div>
                      </div>
                    </article>
                  </section>
                )}

                {securitySubTab === 'admins' && admin.role === 'superadmin' && (
                  <section className="adm-panel-grid">
                    <article className="adm-clean-card">
                      <div className="adm-micro-heading">TAMBAH ADMIN</div>
                      <form className="adm-form" onSubmit={handleCreateAdminUser}>
                        <div className="adm-field">
                          <label>Nama Lengkap</label>
                          <input
                            type="text"
                            className="adm-input"
                            required
                            value={newAdminForm.namaLengkap}
                            onChange={(e) => setNewAdminForm((p) => ({ ...p, namaLengkap: e.target.value }))}
                            placeholder="Nama staf"
                          />
                        </div>
                        <div className="adm-field">
                          <label>Username / Email</label>
                          <input
                            type="text"
                            className="adm-input"
                            required
                            value={newAdminForm.username}
                            onChange={(e) => setNewAdminForm((p) => ({ ...p, username: e.target.value }))}
                            placeholder="admin_baru"
                          />
                        </div>
                        <div className="adm-field">
                          <label>Password</label>
                          <input
                            type="password"
                            className="adm-input"
                            autoComplete="new-password"
                            required
                            value={newAdminForm.password}
                            onChange={(e) => setNewAdminForm((p) => ({ ...p, password: e.target.value }))}
                            placeholder="Min. 10 karakter kuat"
                          />
                        </div>
                        <button type="submit" className="btn-pill-dark btn-sm" disabled={newAdminBusy}>
                          {newAdminBusy ? 'Menyimpan...' : 'Simpan Akun'}
                        </button>
                      </form>
                    </article>

                    <article className="adm-clean-card">
                      <div className="adm-micro-heading">DAFTAR AKUN ({adminUsers.length})</div>
                      <div className="adm-simple-list">
                        {adminUsers.map((u) => (
                          <div key={u.id} className="adm-simple-item">
                            <div className="adm-row-texts">
                              <strong className="adm-row-title">{u.namaLengkap}</strong>
                              <span className="adm-row-sub tbl-mono">{u.username}</span>
                            </div>
                            <span className="adm-row-tag">{u.role}</span>
                          </div>
                        ))}
                      </div>
                    </article>
                  </section>
                )}

                {securitySubTab === 'logs' && (
                  <article className="adm-clean-card">
                    <div className="adm-micro-heading">AUDIT LOG TERBARU</div>
                    <div className="adm-simple-list">
                      {auditRows.map((log) => (
                        <div key={log.id} className="adm-simple-item">
                          <div className="adm-row-texts">
                            <strong className="adm-row-title">
                              {log.username || '-'} · {log.action}
                            </strong>
                            <span className="adm-row-sub">
                              {log.detail || '-'} · {log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : '-'}
                            </span>
                          </div>
                          <span className="adm-row-tag tbl-mono">{log.ipAddress || '-'}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
