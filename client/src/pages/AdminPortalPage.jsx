import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { adminApi } from '../services/api.js';
import { toReadableName } from '../utils/format.js';
import CustomSelect from '../components/CustomSelect.jsx';
import AdminAuthStage from '../components/AdminAuthStage.jsx';
import '../styles/admin.css';

function formatByteSize(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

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

  // Active workspace tab
  const [activeTab, setActiveTab] = useState('master');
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
    schedule: 'Setiap 3 hari pukul 02:00',
    cron: '0 2 */3 * *',
    retentionDays: 30,
    files: [],
  });
  const [backupDownloading, setBackupDownloading] = useState('');
  const [loadingTab, setLoadingTab] = useState(false);

  // Search filters & pagination per tab
  const [searchText, setSearchText] = useState('');
  const [subOpdFilter, setSubOpdFilter] = useState('');
  const [masterJenisFilter, setMasterJenisFilter] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const PAGE_SIZE = 25;

  // Editor form state (inline — tidak memakai popup)
  const [editorMode, setEditorMode] = useState(null); // null | 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState({});
  const [saving, setSaving] = useState(false);

  // Security password & 2FA state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [totpSetup, setTotpSetup] = useState(null); // { secret, otpauthUrl }
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [totpDisablePw, setTotpDisablePw] = useState('');
  const [totpBusy, setTotpBusy] = useState(false);

  // Tambahkan meta noindex, nofollow selama berada di halaman admin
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

  // Cek sesi saat halaman dibuka (tanpa memicu error 401 di console browser)
  const initialLoadedAdminRef = useRef(null);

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
          const [masterRes, opdRes, subRes, katRes, desaRes] = await Promise.all([
            adminApi.listMaster('', ''),
            adminApi.listOpd(''),
            adminApi.listSubdomains('', ''),
            adminApi.listKatalog(''),
            adminApi.listDesa(''),
          ]);
          setMasterRows(masterRes.rows || []);
          setOpdRows(opdRes.rows || []);
          setSubRows(subRes.rows || []);
          setKatRows(katRes.rows || []);
          setDesaRows(desaRes.rows || []);
          return;
        }

        // Selalu muat daftar OPD agar dropdown OPD di form selalu terbaru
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
            admin.role === 'superadmin' ? adminApi.listAdmins().catch(() => ({ rows: [] })) : Promise.resolve({ rows: [] }),
          ]);
          setAuditRows(auditRes.rows || []);
          setAdminUsers(adminsRes.rows || []);
        } else if (tab === 'backup') {
          const res = await adminApi.listBackups();
          setBackupInfo({
            schedule: res.schedule || 'Setiap 3 hari pukul 02:00',
            cron: res.cron || '0 2 */3 * *',
            retentionDays: res.retentionDays || 30,
            files: res.files || [],
          });
        }
      } catch (err) {
        if (err.status === 401) {
          setAdmin(null);
          setLoginError('Sesi Anda telah berakhir. Silakan login kembali.');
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
      if (err.requireTotp) {
        setRequireTotp(true);
      }
      setLoginError(err.message || 'Gagal login.');
    } finally {
      setLoginBusy(false);
    }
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
      showToast('success', res?.message || '2FA berhasil diaktifkan.');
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
      showToast('success', `Backup ${result.filename} (${formatByteSize(result.size)}) berhasil diunduh.`);
    } catch (err) {
      if (err.status === 401) {
        setAdmin(null);
        setLoginError('Sesi Anda telah berakhir. Silakan login kembali.');
      } else {
        showToast('error', err.message || 'Gagal mengunduh backup database.');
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
      showToast('success', res?.message || 'Akun admin baru berhasil ditambahkan.');
      setNewAdminForm({ namaLengkap: '', username: '', password: '' });
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal menambahkan akun admin.');
    } finally {
      setNewAdminBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // ignore
    }
    setAdmin(null);
    setEditorMode(null);
    setEditingId(null);
  };

  const switchTab = (nextTab, event) => {
    setActiveTab(nextTab);
    setSearchText('');
    setSubOpdFilter('');
    setMasterJenisFilter('');
    setEditorMode(null);
    setEditingId(null);
    setConfirmDeleteId(null);
    setPage(1);
    event?.currentTarget?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const openCreateForm = () => {
    setEditorMode('create');
    setEditingId(null);
    if (activeTab === 'master') setFormState({ ...EMPTY_MASTER });
    else if (activeTab === 'opd') setFormState({ ...EMPTY_OPD });
    else if (activeTab === 'subdomains') setFormState({ ...EMPTY_SUBDOMAIN, opdId: opdRows[0]?.id || '' });
    else if (activeTab === 'katalog') setFormState({ ...EMPTY_KATALOG, opdId: opdRows[0]?.id || '', namaAplikasi: opdRows[0]?.namaOpd || '' });
    else if (activeTab === 'desa') setFormState({ ...EMPTY_DESA });
  };

  const openEditForm = (row) => {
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
        res =
          editorMode === 'create'
            ? await adminApi.createMaster(formState)
            : await adminApi.updateMaster(editingId, formState);
      } else if (activeTab === 'opd') {
        res =
          editorMode === 'create'
            ? await adminApi.createOpd(formState)
            : await adminApi.updateOpd(editingId, formState);
      } else if (activeTab === 'subdomains') {
        res =
          editorMode === 'create'
            ? await adminApi.createSubdomain(formState)
            : await adminApi.updateSubdomain(editingId, formState);
      } else if (activeTab === 'katalog') {
        res =
          editorMode === 'create'
            ? await adminApi.createKatalog(formState)
            : await adminApi.updateKatalog(editingId, formState);
      } else if (activeTab === 'desa') {
        res =
          editorMode === 'create'
            ? await adminApi.createDesa(formState)
            : await adminApi.updateDesa(editingId, formState);
      }
      showToast('success', res?.message || 'Data berhasil disimpan.');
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
      showToast('success', res?.message || 'Data berhasil dihapus.');
      setConfirmDeleteId(null);
      await loadAllCountsAndTab(activeTab, searchText, subOpdFilter);
    } catch (err) {
      showToast('error', err.message || 'Gagal menghapus data.');
    } finally {
      setDeletingId(null);
    }
  };

  const renderRowActions = (r, allowEdit = true) => (
    <div className="adm-row-actions">
      {confirmDeleteId === r.id ? (
        <>
          <button
            type="button"
            className="adm-btn-del"
            disabled={deletingId === r.id}
            onClick={() => handleDeleteRow(r)}
          >
            {deletingId === r.id ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
          <button
            type="button"
            className="adm-btn-edit"
            onClick={() => setConfirmDeleteId(null)}
          >
            Batal
          </button>
        </>
      ) : (
        <>
          {allowEdit && (
            <button type="button" className="adm-btn-edit" onClick={() => openEditForm(r)}>
              Edit
            </button>
          )}
          <button
            type="button"
            className="adm-btn-del"
            onClick={() => setConfirmDeleteId(r.id)}
          >
            Hapus
          </button>
        </>
      )}
    </div>
  );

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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('error', 'Konfirmasi password baru tidak cocok.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await adminApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
      showToast('success', res?.message || 'Password berhasil diperbarui.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await loadAllCountsAndTab('security', '', '');
    } catch (err) {
      showToast('error', err.message || 'Gagal memperbarui password.');
    } finally {
      setPwBusy(false);
    }
  };

  const setField = (key, val) => setFormState((prev) => ({ ...prev, [key]: val }));

  const opdSelectOptions = useMemo(
    () =>
      opdRows.map((o) => ({
        value: o.id,
        label: toReadableName(o.namaOpd),
        badge: o.singkatan || undefined,
        sublabel: `${toReadableName((o.kategori || 'OPD').replace(/_/g, ' '))}${o.picNama ? ` · PIC: ${o.picNama}` : ''}`,
      })),
    [opdRows]
  );

  const opdFilterOptions = useMemo(
    () => [
      { value: '', label: 'Semua Dinas / OPD', sublabel: `Tampilkan seluruh ${opdRows.length} instansi` },
      ...opdSelectOptions,
    ],
    [opdRows.length, opdSelectOptions]
  );

  const opdOptionalOptions = useMemo(
    () => [
      { value: '', label: 'Isi manual (tanpa tautan OPD)', sublabel: 'Tulis nama instansi sendiri di kolom sebelah' },
      ...opdSelectOptions,
    ],
    [opdSelectOptions]
  );

  const opdCategoryOptions = useMemo(
    () =>
      OPD_CATEGORIES.map((c) => ({
        value: c,
        label: toReadableName(c.replace(/_/g, ' ')),
      })),
    []
  );

  const masterJenisOptions = useMemo(
    () =>
      MASTER_JENIS_LIST.map((j) => ({
        value: j,
        label: j,
      })),
    []
  );

  const masterJenisFilterOptions = useMemo(
    () => [
      { value: '', label: 'Semua Jenis Master', sublabel: 'OPD, Kecamatan, Kelurahan, Desa, Puskesmas' },
      ...masterJenisOptions,
    ],
    [masterJenisOptions]
  );

  const masterSubJenisOptions = useMemo(
    () =>
      MASTER_SUB_JENIS_LIST.map((s) => ({
        value: s,
        label: s,
      })),
    []
  );

  const subdomainTypeOptions = useMemo(
    () => [
      { value: 'WEBSITE', label: 'Website Utama', sublabel: 'Portal profil resmi instansi', dotColor: '#24A46B' },
      { value: 'APLIKASI', label: 'Subdomain Aplikasi', sublabel: 'Layanan digital / sistem informasi', dotColor: '#0E78C9' },
    ],
    []
  );

  const layananOptions = useMemo(
    () => [
      { value: 'Layanan Publik', label: 'Layanan Publik', sublabel: 'Digunakan oleh masyarakat umum', dotColor: '#24A46B' },
      { value: 'Layanan Administrasi', label: 'Layanan Administrasi', sublabel: 'Operasional internal pemerintahan', dotColor: '#E29D26' },
    ],
    []
  );

  const lokasiServerOptions = useMemo(
    () => [
      { value: 'Diskominfo', label: 'Server Diskominfo', sublabel: 'Pusat data internal Kab. Purwakarta', dotColor: '#0E78C9' },
      { value: 'Luar Diskominfo', label: 'Server Luar Diskominfo', sublabel: 'Hosting eksternal / kementerian / cloud', dotColor: '#0B90B8' },
    ],
    []
  );

  if (checkingAuth) {
    return (
      <div className="adm-auth-shell">
        <div className="adm-auth-stage">
          <div className="adm-auth-body">
            <div className="adm-auth-card adm-auth-checking">
              Memeriksa sesi keamanan...
            </div>
          </div>
        </div>
      </div>
    );
  }

  //
  // TAMPILAN LOGIN & DAFTAR ADMIN
  //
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
        onRegisterSubmit={(payload) => adminApi.register(payload)}
      />
    );
  }

  // WORKSPACE KELOLA DATA ADMIN (FULL CRUD + PIC + SECURITY)
  return (
    <div className="adm-shell">
      <div className="adm-frame">
        {/* Top Bar Admin */}
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <div className="adm-login-logo">
              <img src="/assets/logo-diskominfo-mark.png" alt="Logo Diskominfo" />
            </div>
            <div className="adm-topbar-text">
              <h1 className="adm-topbar-title">Panel Kelola Dashboard Purwakarta</h1>
              <p className="adm-topbar-sub">
                Perubahan data langsung tampil secara real-time di dashboard publik
              </p>
            </div>
          </div>

          <div className="adm-topbar-right">
            <span className="adm-user-pill" title={`${admin.namaLengkap} (${admin.username})`}>
              <span className="badge-dot is-dot-green" />
              <span className="adm-user-pill-text">
                {admin.namaLengkap} ({admin.username})
              </span>
            </span>
            <div className="adm-topbar-btns">
              <a href="/" target="_blank" rel="noopener noreferrer" className="btn-soft btn-sm adm-public-link">
                Website Publik ↗
              </a>
              <button type="button" className="adm-btn-danger" onClick={handleLogout}>
                Keluar
              </button>
            </div>
          </div>
        </header>

        {/* Tab Navigasi Entitas */}
        <nav className="adm-tabs" aria-label="Menu Kelola Data">
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'master' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('master', e)}
          >
            Data Master
            {masterRows.length > 0 && <span className="adm-tab-count">{masterRows.length}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'subdomains' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('subdomains', e)}
          >
            Subdomain & Website
            {subRows.length > 0 && <span className="adm-tab-count">{subRows.length}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'opd' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('opd', e)}
          >
            Dinas / Instansi (OPD)
            {opdRows.length > 0 && <span className="adm-tab-count">{opdRows.length}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'katalog' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('katalog', e)}
          >
            Katalog Aplikasi
            {katRows.length > 0 && <span className="adm-tab-count">{katRows.length}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'desa' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('desa', e)}
          >
            Domain Desa.id
            {desaRows.length > 0 && <span className="adm-tab-count">{desaRows.length}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'backup' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('backup', e)}
          >
            Backup DB
          </button>
          <button
            type="button"
            className={`adm-tab-btn ${activeTab === 'security' ? 'is-active' : ''}`}
            onClick={(e) => switchTab('security', e)}
          >
            Keamanan & Audit Log
          </button>
        </nav>

        {toast.text && (
          <div className={`adm-alert ${toast.type === 'error' ? 'is-error' : 'is-success'}`} role="status">
            {toast.text}
          </div>
        )}

        {/* Konten Tab */}
        {activeTab !== 'security' && activeTab !== 'backup' ? (
          <section className="bento-card">
            {/* Toolbar Pencarian & Tombol Tambah */}
            <div className="adm-toolbar">
              <div className="adm-toolbar-filters">
                <input
                  type="search"
                  className="adm-input adm-search-box"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={
                    activeTab === 'master'
                      ? 'Cari nama OPD, kecamatan, kelurahan, puskesmas...'
                      : activeTab === 'opd'
                      ? 'Cari nama dinas, singkatan, atau PIC...'
                      : activeTab === 'subdomains'
                      ? 'Cari domain, dinas, atau PIC...'
                      : activeTab === 'katalog'
                      ? 'Cari URL, instansi, IP server, atau PIC...'
                      : 'Cari kecamatan, desa, domain desa, atau PIC...'
                  }
                />

                {activeTab === 'master' && (
                  <CustomSelect
                    className="adm-opd-filter-select"
                    value={masterJenisFilter}
                    onChange={(val) => setMasterJenisFilter(val)}
                    options={masterJenisFilterOptions}
                    placeholder="Semua Jenis Master"
                  />
                )}

                {activeTab === 'subdomains' && (
                  <CustomSelect
                    className="adm-opd-filter-select"
                    value={subOpdFilter}
                    onChange={(val) => setSubOpdFilter(val)}
                    options={opdFilterOptions}
                    placeholder="Semua Dinas / OPD"
                    searchable={true}
                    searchPlaceholder="Cari dinas / singkatan (mis. BKPSDM)..."
                  />
                )}
              </div>

              <div className="adm-toolbar-actions">
                <button
                  type="button"
                  className="btn-soft btn-sm"
                  disabled={loadingTab}
                  onClick={() => loadAllCountsAndTab(activeTab, searchText, subOpdFilter)}
                  title="Muat ulang data terbaru dari database"
                >
                  {loadingTab ? 'Memuat...' : 'Muat Ulang'}
                </button>
                <button type="button" className="btn-pill-dark btn-sm" onClick={openCreateForm}>
                  + Tambah{' '}
                  {activeTab === 'master'
                    ? 'Data Master'
                    : activeTab === 'opd'
                    ? 'Dinas / OPD'
                    : activeTab === 'subdomains'
                    ? 'Subdomain Baru'
                    : activeTab === 'katalog'
                    ? 'Aplikasi Baru'
                    : 'Domain Desa'}
                </button>
              </div>
            </div>

            {/* Inline Editor Form (Create / Edit) */}
            {editorMode && (
              <form className="adm-editor-box" onSubmit={handleSaveForm}>
                <div className="adm-editor-head">
                  <h2 className="adm-editor-title">
                    {editorMode === 'create' ? 'Tambah Data Baru' : 'Edit Data'} —{' '}
                    {activeTab === 'master'
                      ? 'Data Master Instansi & Wilayah'
                      : activeTab === 'opd'
                      ? 'Dinas / Instansi (OPD)'
                      : activeTab === 'subdomains'
                      ? 'Subdomain / Website'
                      : activeTab === 'katalog'
                      ? 'Katalog Aplikasi'
                      : 'Domain Desa.id'}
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

                {/* Form fields spesifik per tab */}
                {activeTab === 'master' && (
                  <div className="adm-grid-3">
                    <div className="adm-field adm-span-2">
                      <label>Nama Instansi / Unit *</label>
                      <input
                        className="adm-input"
                        required
                        value={formState.namaInstansi || ''}
                        onChange={(e) => setField('namaInstansi', e.target.value)}
                        placeholder="Mis. Dinas Komunikasi dan Informatika / Puskesmas Purwakarta"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Singkatan (opsional)</label>
                      <input
                        className="adm-input"
                        value={formState.singkatan || ''}
                        onChange={(e) => setField('singkatan', e.target.value)}
                        placeholder="Mis. DISKOMINFO"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Jenis Utama *</label>
                      <CustomSelect
                        value={formState.jenis || 'OPD'}
                        onChange={(val) => {
                          setFormState((prev) => ({
                            ...prev,
                            jenis: val,
                            subJenis: val === 'OPD' ? (prev.subJenis || 'Dinas') : val,
                          }));
                        }}
                        options={masterJenisOptions}
                        placeholder="Pilih jenis utama"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Sub-Kategori Unit</label>
                      <CustomSelect
                        value={formState.subJenis || 'Dinas'}
                        onChange={(val) => setField('subJenis', val)}
                        options={masterSubJenisOptions}
                        placeholder="Pilih sub-kategori"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Nomor Urut (kosongkan = otomatis)</label>
                      <input
                        type="number"
                        min="0"
                        className="adm-input"
                        value={formState.urutan ?? ''}
                        onChange={(e) => setField('urutan', e.target.value)}
                        placeholder="Otomatis di akhir"
                      />
                    </div>
                    <div className="adm-field adm-span-full">
                      <label>Alamat Domain / Website (opsional)</label>
                      <input
                        className="adm-input"
                        value={formState.domain || ''}
                        onChange={(e) => setField('domain', e.target.value)}
                        placeholder="Mis. pkmbojong.purwakartakab.go.id"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'opd' && (
                  <div className="adm-grid-3">
                    <div className="adm-field">
                      <label>Nama Dinas / Instansi (OPD) *</label>
                      <input
                        className="adm-input"
                        required
                        value={formState.namaOpd || ''}
                        onChange={(e) => setField('namaOpd', e.target.value)}
                        placeholder="Mis. DINAS KOMUNIKASI DAN INFORMATIKA"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Singkatan</label>
                      <input
                        className="adm-input"
                        value={formState.singkatan || ''}
                        onChange={(e) => setField('singkatan', e.target.value)}
                        placeholder="Mis. DISKOMINFO"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Kategori</label>
                      <CustomSelect
                        value={formState.kategori || 'DINAS'}
                        onChange={(val) => setField('kategori', val)}
                        options={opdCategoryOptions}
                        placeholder="Pilih kategori instansi"
                      />
                    </div>
                    <div className="adm-field adm-span-full">
                      <label>Alamat Kantor</label>
                      <input
                        className="adm-input"
                        value={formState.alamatKantor || ''}
                        onChange={(e) => setField('alamatKantor', e.target.value)}
                        placeholder="Alamat lengkap kantor instansi"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'subdomains' && (
                  <>
                    <div className="adm-grid-3">
                      <div className="adm-field adm-span-2">
                        <label>Dinas / Instansi (OPD) *</label>
                        <CustomSelect
                          required={true}
                          value={formState.opdId || ''}
                          onChange={(val) => setField('opdId', Number(val))}
                          options={opdSelectOptions}
                          placeholder="Pilih Dinas / Instansi..."
                          searchable={true}
                          searchPlaceholder="Ketik nama dinas atau singkatan (BKPSDM, DINKES, ...)..."
                        />
                      </div>
                      <div className="adm-field">
                        <label>Jenis *</label>
                        <CustomSelect
                          value={formState.keterangan || 'APLIKASI'}
                          onChange={(val) => setField('keterangan', val)}
                          options={subdomainTypeOptions}
                        />
                      </div>
                    </div>

                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>Alamat Domain / Subdomain *</label>
                        <input
                          className="adm-input"
                          required
                          value={formState.domainName || ''}
                          onChange={(e) => setField('domainName', e.target.value)}
                          placeholder="contoh.purwakartakab.go.id"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Nama Aplikasi / Layanan</label>
                        <input
                          className="adm-input"
                          value={formState.catatan || ''}
                          onChange={(e) => setField('catatan', e.target.value)}
                          placeholder="Nama aplikasi atau portal resmi"
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label>Deskripsi Website / Aplikasi</label>
                      <textarea
                        className="adm-textarea"
                        value={formState.deskripsi || ''}
                        onChange={(e) => setField('deskripsi', e.target.value)}
                        placeholder="Penjelasan singkat fungsi website/subdomain ini..."
                      />
                    </div>
                  </>
                )}

                {activeTab === 'katalog' && (
                  <>
                    <div className="adm-grid-3">
                      <div className="adm-field">
                        <label>Tautkan ke OPD (opsional)</label>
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
                          placeholder="Pilih OPD atau isi manual..."
                          searchable={true}
                          searchPlaceholder="Cari dinas / singkatan..."
                        />
                      </div>
                      <div className="adm-field">
                        <label>Nama Instansi Pengelola *</label>
                        <input
                          className="adm-input"
                          required
                          value={formState.namaAplikasi || ''}
                          onChange={(e) => setField('namaAplikasi', e.target.value)}
                          placeholder="Nama instansi"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Alamat URL Aplikasi *</label>
                        <input
                          className="adm-input"
                          required
                          value={formState.url || ''}
                          onChange={(e) => setField('url', e.target.value)}
                          placeholder="aplikasi.purwakartakab.go.id"
                        />
                      </div>
                    </div>

                    <div className="adm-grid-3">
                      <div className="adm-field">
                        <label>Sektor Layanan</label>
                        <CustomSelect
                          value={formState.layanan || 'Layanan Publik'}
                          onChange={(val) => setField('layanan', val)}
                          options={layananOptions}
                        />
                      </div>
                      <div className="adm-field">
                        <label>Alamat Server (IP)</label>
                        <input
                          className="adm-input"
                          value={formState.serverIp || ''}
                          onChange={(e) => setField('serverIp', e.target.value)}
                          placeholder="103.133.x.x atau -"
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
                        <label>Deskripsi Aplikasi</label>
                        <input
                          className="adm-input"
                          value={formState.deskripsi || ''}
                          onChange={(e) => setField('deskripsi', e.target.value)}
                          placeholder="Kegunaan aplikasi"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Catatan</label>
                        <input
                          className="adm-input"
                          value={formState.catatan || ''}
                          onChange={(e) => setField('catatan', e.target.value)}
                          placeholder="Catatan teknis"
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
                          placeholder="Mis. JATILUHUR"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Nama Desa *</label>
                        <input
                          className="adm-input"
                          required
                          value={formState.namaDesa || ''}
                          onChange={(e) => setField('namaDesa', e.target.value)}
                          placeholder="Mis. CIKAOBANDUNG"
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
                          placeholder="WEBSITE DESA"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Catatan</label>
                        <input
                          className="adm-input"
                          value={formState.catatan || ''}
                          onChange={(e) => setField('catatan', e.target.value)}
                          placeholder="Catatan singkat website desa"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Bagian PIC (Penanggung Jawab) — Tersedia untuk OPD, Subdomain, Katalog, Desa */}
                {activeTab !== 'master' && (
                  <>
                    <div className="adm-section-divider">
                      Data PIC (Penanggung Jawab) — Kosongkan jika ingin mewarisi PIC OPD / data default
                    </div>
                    <div className="adm-grid-4">
                      <div className="adm-field">
                        <label>Nama PIC</label>
                        <input
                          className="adm-input"
                          value={formState.picNama || ''}
                          onChange={(e) => setField('picNama', e.target.value)}
                          placeholder="Nama lengkap PIC"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Jabatan / Peran PIC</label>
                        <input
                          className="adm-input"
                          value={formState.picJabatan || ''}
                          onChange={(e) => setField('picJabatan', e.target.value)}
                          placeholder="Pranata Komputer / Operator"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Kontak / WA PIC</label>
                        <input
                          className="adm-input"
                          value={formState.picKontak || ''}
                          onChange={(e) => setField('picKontak', e.target.value)}
                          placeholder="0812-xxxx-xxxx"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Email PIC</label>
                        <input
                          className="adm-input"
                          type="email"
                          value={formState.picEmail || ''}
                          onChange={(e) => setField('picEmail', e.target.value)}
                          placeholder="pic@purwakartakab.go.id"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="adm-editor-actions">
                  <button
                    type="button"
                    className="btn-pill-white btn-sm"
                    onClick={() => { setEditorMode(null); setEditingId(null); }}
                  >
                    Batal
                  </button>
                  <button type="submit" className="btn-pill-dark btn-sm" disabled={saving}>
                    {saving ? 'Menyimpan...' : editorMode === 'create' ? 'Simpan Data Baru' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            )}

            {/* Tabel Data per Tab */}
            <div className="adm-table-wrap">
              {loadingTab ? (
                <div className="panel-empty">Memuat data...</div>
              ) : pagedRows.length === 0 ? (
                <div className="panel-empty">Tidak ada data yang cocok dengan pencarian Anda.</div>
              ) : activeTab === 'master' ? (
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>No</th>
                      <th>Nama Instansi / Unit</th>
                      <th>Singkatan / Domain</th>
                      <th>Jenis</th>
                      <th>Sub-Kategori</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.urutan || '-'}</td>
                        <td><strong>{r.namaInstansi}</strong></td>
                        <td>
                          <div>{r.singkatan || '-'}</div>
                          {r.domain && <small className="tbl-mono" style={{ color: 'var(--brand-blue)' }}>{r.domain}</small>}
                        </td>
                        <td><span className="badge-soft">{r.jenis}</span></td>
                        <td>{r.subJenis || '-'}</td>
                        <td>{renderRowActions(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : activeTab === 'opd' ? (
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Nama Dinas / OPD</th>
                      <th>Singkatan</th>
                      <th>Kategori</th>
                      <th>PIC Utama</th>
                      <th>Kontak PIC</th>
                      <th>Total Web</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{toReadableName(r.namaOpd)}</strong></td>
                        <td>{r.singkatan || '-'}</td>
                        <td><span className="badge-soft">{r.kategori}</span></td>
                        <td>
                          <div>{r.picNama || '-'}</div>
                          <small style={{ color: 'var(--text-muted)' }}>{r.picJabatan || ''}</small>
                        </td>
                        <td>
                          <div>{r.picKontak || '-'}</div>
                          <small style={{ color: 'var(--text-muted)' }}>{r.picEmail || ''}</small>
                        </td>
                        <td><strong>{r.totalSubdomain}</strong></td>
                        <td>{renderRowActions(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : activeTab === 'subdomains' ? (
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Alamat Website / Subdomain</th>
                      <th>Nama Layanan</th>
                      <th>Dinas / OPD</th>
                      <th>Jenis</th>
                      <th>PIC</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((r) => (
                      <tr key={r.id}>
                        <td><strong className="tbl-mono">{r.domainName}</strong></td>
                        <td>{r.catatan || '-'}</td>
                        <td>{toReadableName(r.namaOpd)}</td>
                        <td>
                          <span className={`badge-cat ${r.keterangan === 'WEBSITE' ? 'is-web' : 'is-app'}`}>
                            {r.keterangan === 'WEBSITE' ? 'Website Utama' : 'Aplikasi'}
                          </span>
                        </td>
                        <td>
                          <div>{r.picNama || r.opdPicNama || '-'}</div>
                          <small style={{ color: 'var(--text-muted)' }}>
                            {r.picKontak || (r.picNama ? 'PIC Khusus' : 'Mengikuti PIC OPD')}
                          </small>
                        </td>
                        <td>{renderRowActions(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : activeTab === 'katalog' ? (
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>URL Aplikasi</th>
                      <th>Nama Layanan</th>
                      <th>Instansi</th>
                      <th>Sektor Layanan</th>
                      <th>Server IP / Lokasi</th>
                      <th>PIC</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((r) => (
                      <tr key={r.id}>
                        <td><strong className="tbl-mono">{r.url}</strong></td>
                        <td>{r.catatan || '-'}</td>
                        <td>{toReadableName(r.namaAplikasi)}</td>
                        <td>{r.layanan}</td>
                        <td>
                          <div className="tbl-mono">{r.serverIp}</div>
                          <small style={{ color: 'var(--text-muted)' }}>{r.lokasiServer}</small>
                        </td>
                        <td>{r.picNama || '-'}</td>
                        <td>{renderRowActions(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Domain Desa.id</th>
                      <th>Nama Desa</th>
                      <th>Kecamatan</th>
                      <th>Kategori</th>
                      <th>PIC Desa</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((r) => (
                      <tr key={r.id}>
                        <td><strong className="tbl-mono">{r.domainDesa}</strong></td>
                        <td>{toReadableName(r.namaDesa)}</td>
                        <td>{toReadableName(r.kecamatan)}</td>
                        <td><span className="badge-cat is-web">{toReadableName(r.keterangan || 'Website Desa')}</span></td>
                        <td>
                          <div>{r.picNama || '-'}</div>
                          <small style={{ color: 'var(--text-muted)' }}>{r.picKontak || ''}</small>
                        </td>
                        <td>{renderRowActions(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {currentList.length > 0 && (
              <div className="tbl-footer adm-pager-foot">
                <span className="tbl-range">
                  Menampilkan <strong>{startIdx + 1}–{Math.min(startIdx + pagedRows.length, currentList.length)}</strong> dari{' '}
                  <strong>{currentList.length}</strong> data
                </span>
                <div className="tbl-pager" role="navigation" aria-label="Paginasi tabel admin">
                  <span className="tbl-page-info">
                    Hal {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="tbl-page-btn"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Halaman sebelumnya"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="tbl-page-btn"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Halaman berikutnya"
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : activeTab === 'backup' ? (
          /* Tab Backup & Arsip Database */
          <section className="adm-sec-grid">
            <article className="bento-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Unduh Backup Database</h2>
                  <p className="card-hint">
                    Hasil backup terverifikasi berformat <strong>.sql.gz</strong> (kompresi) atau <strong>.sql</strong> (teks polos UTF-8) siap restore ke MySQL
                  </p>
                </div>
              </div>

              <div className="adm-backup-body">
                <div className="adm-backup-meta">
                  <div className="adm-backup-row">
                    <span className="adm-backup-label">Jadwal Backup Otomatis Server</span>
                    <strong>{backupInfo.schedule}</strong>
                  </div>
                  <div className="adm-backup-row">
                    <span className="adm-backup-label">Ekspresi Cron</span>
                    <code className="tbl-mono">{backupInfo.cron}</code>
                  </div>
                  <div className="adm-backup-row">
                    <span className="adm-backup-label">Masa Simpan Arsip</span>
                    <strong>{backupInfo.retentionDays} hari terakhir</strong>
                  </div>
                </div>

                <div className="adm-backup-actions">
                  <button
                    type="button"
                    className="btn-pill-dark btn-sm"
                    disabled={Boolean(backupDownloading)}
                    onClick={() => handleDownloadBackup('', 'gz')}
                  >
                    {backupDownloading === '__live_gz__' ? 'Menyiapkan .sql.gz...' : 'Unduh Backup Live (.sql.gz)'}
                  </button>
                  <button
                    type="button"
                    className="btn-soft btn-sm"
                    disabled={Boolean(backupDownloading)}
                    onClick={() => handleDownloadBackup('', 'sql')}
                  >
                    {backupDownloading === '__live_sql__' ? 'Menyiapkan .sql...' : 'Unduh SQL Polos (.sql)'}
                  </button>
                  <button
                    type="button"
                    className="btn-soft btn-sm"
                    disabled={loadingTab}
                    onClick={() => loadAllCountsAndTab('backup', '', '')}
                  >
                    Muat Ulang Arsip
                  </button>
                </div>

                <p className="adm-backup-note">
                  Catatan: setiap pengunduhan backup dicatat otomatis di <strong>Audit Log</strong> dan divalidasi ukuran serta header gzip sebelum disimpan agar tidak pernah menghasilkan file 0 KB.
                </p>
              </div>
            </article>

            <article className="bento-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Arsip Backup Terjadwal di Server</h2>
                  <p className="card-hint">
                    File otomatis hasil cron (<code>0 2 */3 * *</code>) yang tersimpan di server
                  </p>
                </div>
              </div>

              {backupInfo.files.length === 0 ? (
                <div className="panel-empty adm-backup-empty">
                  Belum ada file arsip terjadwal di direktori server. Anda tetap dapat mengunduh snapshot terbaru kapan saja melalui tombol <strong>Unduh Backup Live</strong> di samping.
                </div>
              ) : (
                <div className="adm-table-wrap">
                  <table className="adm-table is-compact">
                    <thead>
                      <tr>
                        <th>Nama File</th>
                        <th>Ukuran</th>
                        <th>Waktu</th>
                        <th className="adm-text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backupInfo.files.map((file) => {
                        const isCorrupt = file.isValid === false || Number(file.sizeBytes || 0) < 64;
                        return (
                          <tr key={file.name}>
                            <td className="tbl-mono">{file.name}</td>
                            <td>
                              {isCorrupt ? (
                                <span className="badge-soft badge-coral-soft">Rusak ({formatByteSize(file.sizeBytes)})</span>
                              ) : (
                                formatByteSize(file.sizeBytes)
                              )}
                            </td>
                            <td className="tbl-tiny-text">
                              {file.modifiedAt ? new Date(file.modifiedAt).toLocaleString('id-ID') : '-'}
                            </td>
                            <td className="adm-text-right">
                              <button
                                type="button"
                                className="btn-soft btn-sm"
                                disabled={isCorrupt || Boolean(backupDownloading)}
                                onClick={() => handleDownloadBackup(file.name)}
                                title={isCorrupt ? 'Arsip kosong/rusak — gunakan Unduh Backup Live' : 'Unduh arsip'}
                              >
                                {backupDownloading === file.name ? 'Mengunduh...' : isCorrupt ? 'Tidak Valid' : 'Unduh'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          </section>
        ) : (
          /* Tab Keamanan & Audit Log */
          <section className="adm-sec-grid">
            <article className="bento-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Ganti Password Administrator</h2>
                  <p className="card-hint">
                    Minimal 10 karakter, wajib huruf besar, huruf kecil, angka, dan simbol
                  </p>
                </div>
              </div>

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
                  {pwBusy ? 'Memperbarui...' : 'Simpan Password Baru'}
                </button>
              </form>

              <div className="adm-section-divider">
                Verifikasi 2 Langkah (2FA Authenticator) &amp; Manajemen Sesi
              </div>

              <div className="adm-sec-stack">
                <div className="adm-sec-row">
                  <span className="adm-sec-status">
                    Status 2FA:{' '}
                    <strong className={admin.totpEnabled ? 'is-on' : 'is-off'}>
                      {admin.totpEnabled ? 'Terpasang (TOTP Aktif)' : 'Belum Diaktifkan'}
                    </strong>
                  </span>
                  {!admin.totpEnabled && !totpSetup && (
                    <button type="button" className="btn-soft btn-sm" disabled={totpBusy} onClick={handleSetupTotp}>
                      Aktifkan 2FA Authenticator
                    </button>
                  )}
                </div>

                {totpSetup && !admin.totpEnabled && (
                  <form className="adm-form adm-totp-box" onSubmit={handleEnableTotp}>
                    <div className="adm-field">
                      <label>Kunci Rahasia Authenticator (Google Authenticator / Authy)</label>
                      <input className="adm-input tbl-mono" readOnly value={totpSetup.secret} />
                    </div>
                    <div className="adm-field">
                      <label>Masukkan Kode 6 Digit dari Aplikasi Authenticator</label>
                      <input
                        className="adm-input"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={totpVerifyCode}
                        onChange={(e) => setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6 digit angka"
                      />
                    </div>
                    <div className="adm-totp-actions">
                      <button type="submit" className="btn-pill-dark btn-sm" disabled={totpBusy}>
                        Verifikasi &amp; Pasang 2FA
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
                      <label>Konfirmasi Password untuk Nonaktifkan 2FA</label>
                      <input
                        type="password"
                        className="adm-input"
                        required
                        value={totpDisablePw}
                        onChange={(e) => setTotpDisablePw(e.target.value)}
                        placeholder="Password saat ini"
                      />
                    </div>
                    <button type="submit" className="adm-btn-danger" disabled={totpBusy}>
                      Nonaktifkan 2FA
                    </button>
                  </form>
                )}

                <div className="adm-session-bar">
                  <span className="adm-session-hint">
                    Cabut seluruh sesi login di browser &amp; perangkat lain
                  </span>
                  <button type="button" className="adm-btn-danger" onClick={handleLogoutAll}>
                    Keluar Semua Perangkat
                  </button>
                </div>
              </div>

              {admin.role === 'superadmin' && (
                <>
                  <div className="adm-section-divider">
                    Tambah Akun Admin Rekan Tim (Khusus Superadmin)
                  </div>

                  <form className="adm-form" onSubmit={handleCreateAdminUser}>
                    <div className="adm-field">
                      <label>Nama Lengkap</label>
                      <input
                        type="text"
                        className="adm-input"
                        required
                        value={newAdminForm.namaLengkap}
                        onChange={(e) => setNewAdminForm((p) => ({ ...p, namaLengkap: e.target.value }))}
                        placeholder="Mis. Budi Santoso (Staf Diskominfo)"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Email atau Username Login</label>
                      <input
                        type="text"
                        className="adm-input"
                        required
                        value={newAdminForm.username}
                        onChange={(e) => setNewAdminForm((p) => ({ ...p, username: e.target.value }))}
                        placeholder="Mis. budi@purwakartakab.go.id"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Password Awal (min. 10 karakter + huruf besar, kecil, angka, simbol)</label>
                      <input
                        type="password"
                        className="adm-input"
                        autoComplete="new-password"
                        required
                        value={newAdminForm.password}
                        onChange={(e) => setNewAdminForm((p) => ({ ...p, password: e.target.value }))}
                        placeholder="Contoh: PwkTim#2026Baru"
                      />
                    </div>
                    <button type="submit" className="btn-pill-dark btn-sm" disabled={newAdminBusy}>
                      {newAdminBusy ? 'Menambahkan...' : '+ Tambah Akun Admin'}
                    </button>
                  </form>

                  {adminUsers.length > 0 && (
                    <div className="adm-admin-list">
                      {adminUsers.map((u) => (
                        <div key={u.id} className="adm-admin-item">
                          <div className="adm-admin-item-meta">
                            <strong>{u.namaLengkap}</strong>
                            <span className="tbl-mono">{u.username}</span>
                          </div>
                          <span className="badge-soft">{u.role}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </article>

            <article className="bento-card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Audit Log Aktivitas Admin</h2>
                  <p className="card-hint">Catatan login, perubahan data, dan keamanan terbaru</p>
                </div>
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table is-compact">
                  <thead>
                    <tr>
                      <th>Waktu</th>
                      <th>Username</th>
                      <th>Aksi</th>
                      <th>Detail</th>
                      <th>IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditRows.map((log) => (
                      <tr key={log.id}>
                        <td className="tbl-tiny-text">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : '-'}
                        </td>
                        <td><strong>{log.username || '-'}</strong></td>
                        <td>
                          <span
                            className={`badge-soft ${
                              log.action.includes('FAILED') || log.action.includes('LOCKED')
                                ? 'badge-coral-soft'
                                : ''
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td>{log.detail || '-'}</td>
                        <td className="tbl-mono">{log.ipAddress || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        )}
      </div>
    </div>
  );
}
