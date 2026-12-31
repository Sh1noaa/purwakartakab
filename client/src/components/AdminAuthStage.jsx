import React, { useState } from 'react';

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="4" />
      <path d="M6.5 9l5.5 4 5.5-4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="3.5" />
      <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" />
      <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.5-3.4 4.1-5 7-5s5.5 1.6 7 5" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8.5" cy="14" r="3.5" />
      <path d="M11.5 11.5L19 4m0 0h-3.5M19 4v3.5M15.5 7.5l2 2" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5.5c0 4.5-3 7.7-7 9.5-4-1.8-7-5-7-9.5V6l7-3z" />
      <path d="M9.5 12.2l1.8 1.8 3.6-3.8" />
    </svg>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.4 5.2A10.4 10.4 0 0 1 12 5c5.2 0 9.1 4.1 10 7-.4 1.3-1.4 3-2.9 4.3M6.2 6.8C4.1 8.2 2.7 10.2 2 12c.9 2.9 4.8 7 10 7 1.4 0 2.7-.3 3.9-.8" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

function LeftEditorialIllustration() {
  return (
    <svg
      className="adm-auth-art adm-auth-art-left"
      viewBox="0 0 280 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Baseline ground */}
      <line x1="10" y1="234" x2="268" y2="234" stroke="#102a47" strokeWidth="1.35" strokeLinecap="round" opacity="0.55" />

      {/* Spark lines above head (delicate motion) */}
      <g className="adm-art-sparks">
        <line x1="121" y1="28" x2="125" y2="41" stroke="#102a47" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="99" y1="42" x2="111" y2="51" stroke="#1d63ed" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="92" y1="67" x2="105" y2="69" stroke="#102a47" strokeWidth="2.1" strokeLinecap="round" />
      </g>

      {/* Stepped white block with upward arrow */}
      <rect x="66" y="160" width="68" height="74" fill="#ffffff" stroke="#102a47" strokeWidth="1.5" />
      <path
        d="M84 224 C98 214 109 197 112 174"
        stroke="#102a47"
        strokeWidth="1.45"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M104 181 L112 173 L118 182"
        stroke="#1d63ed"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Taller Diskominfo sky-blue block */}
      <rect x="134" y="140" width="62" height="94" fill="#c9e0fd" stroke="#102a47" strokeWidth="1.5" />
      <rect x="142" y="148" width="10" height="4" rx="2" fill="#93c5fd" />

      {/* Hair ponytail & head */}
      <path
        d="M126 78 C116 80 112 92 103 95 C106 101 114 104 123 102 C127 101 131 97 132 91 Z"
        fill="#102a47"
      />
      <circle cx="132" cy="76" r="5" fill="#102a47" />
      <circle cx="144" cy="87" r="11" fill="#ffffff" stroke="#102a47" strokeWidth="1.5" />
      {/* Hair fringe */}
      <path d="M134 83 C136 74 149 74 154 82 C148 80 140 81 134 83 Z" fill="#102a47" />
      {/* Subtle face */}
      <circle cx="148" cy="87.5" r="1.2" fill="#102a47" />
      <path d="M145 92 Q147.5 94 150 92" stroke="#102a47" strokeWidth="1.2" strokeLinecap="round" />

      {/* Patterned dark ink shirt */}
      <path
        d="M128 103 C132 99 144 99 150 105 L161 124 L132 134 L121 125 Z"
        fill="#102a47"
      />
      {/* White geometric shirt dots/dashes */}
      <line x1="133" y1="109" x2="138" y2="111" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="143" y1="108" x2="147" y2="112" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="129" y1="118" x2="134" y2="117" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="141" y1="117" x2="146" y2="119" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="135" y1="125" x2="140" y2="124" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />

      {/* Legs & seated silhouette */}
      <path
        d="M131 133 C128 148 134 157 151 157 L179 156 L193 185 L208 180 L191 143 C187 136 180 134 171 134 L154 134 Z"
        fill="#ffffff"
        stroke="#102a47"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Second leg bent */}
      <path
        d="M178 156 L186 196 L198 193 L192 153 Z"
        fill="#ffffff"
        stroke="#102a47"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Shoes */}
      <path d="M185 196 L198 193 L204 205 L186 207 Z" fill="#102a47" />
      <path d="M206 180 L216 176 L224 188 L209 191 Z" fill="#102a47" />

      {/* Arm reaching toward laptop */}
      <path
        d="M148 112 L166 128 L192 124 L194 131 L164 136 L142 120 Z"
        fill="#ffffff"
        stroke="#102a47"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />

      {/* Sleek Diskominfo Blue Laptop */}
      <g className="adm-art-laptop">
        <path
          d="M187 131 L219 131 L234 94 L228 94 L214 126 L187 126 Z"
          fill="#1d63ed"
          stroke="#102a47"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="194" y1="131" x2="220" y2="131" stroke="#102a47" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function RightEditorialIllustration() {
  return (
    <svg
      className="adm-auth-art adm-auth-art-right"
      viewBox="0 0 270 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Delicate cloud flourish behind tall bar */}
      <g className="adm-art-cloud">
        <path
          d="M145 92 C145 77 160 69 175 74 C183 66 201 70 202 84 C216 85 224 98 216 111 C211 119 204 121 198 121 C209 124 214 135 206 145 C201 151 194 152 188 150"
          stroke="#102a47"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>

      {/* Baseline ground */}
      <line x1="6" y1="234" x2="260" y2="234" stroke="#102a47" strokeWidth="1.35" strokeLinecap="round" opacity="0.55" />

      {/* Shorter crisp white block */}
      <rect x="44" y="138" width="76" height="96" fill="#ffffff" stroke="#102a47" strokeWidth="1.5" />
      <line x1="56" y1="154" x2="82" y2="154" stroke="#dbeafe" strokeWidth="4" strokeLinecap="round" />
      <line x1="56" y1="166" x2="96" y2="166" stroke="#eff6ff" strokeWidth="4" strokeLinecap="round" />

      {/* Taller Diskominfo sky-blue block */}
      <rect x="120" y="96" width="84" height="138" fill="#c9e0fd" stroke="#102a47" strokeWidth="1.5" />
      <rect x="132" y="110" width="14" height="5" rx="2.5" fill="#1d63ed" opacity="0.35" />
    </svg>
  );
}

export default function AdminAuthStage({
  username,
  setUsername,
  password,
  setPassword,
  totpCode,
  setTotpCode,
  requireTotp,
  showPw,
  setShowPw,
  loginBusy,
  loginError,
  onLoginSubmit,
  onRegisterSubmit,
}) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [regName, setRegName] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regInvite, setRegInvite] = useState('');
  const [regShowPw, setRegShowPw] = useState(false);
  const [regBusy, setRegBusy] = useState(false);
  const [regFeedback, setRegFeedback] = useState({ type: '', text: '' });

  const switchMode = (nextMode) => {
    setAuthMode(nextMode);
    setRegFeedback({ type: '', text: '' });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegFeedback({ type: '', text: '' });
    setRegBusy(true);
    try {
      const res = await onRegisterSubmit({
        namaLengkap: regName.trim(),
        username: regUser.trim(),
        password: regPassword,
        inviteCode: regInvite.trim(),
      });
      setRegFeedback({
        type: 'success',
        text: res?.message || 'Akun admin berhasil didaftarkan. Silakan masuk.',
      });
      setUsername(regUser.trim());
      setRegName('');
      setRegPassword('');
      setRegInvite('');
      window.setTimeout(() => {
        setAuthMode('login');
      }, 1100);
    } catch (err) {
      setRegFeedback({
        type: 'error',
        text: err.message || 'Gagal mendaftarkan akun administrator.',
      });
    } finally {
      setRegBusy(false);
    }
  };

  return (
    <div className="adm-auth-shell">
      <div className="adm-auth-stage">
        {/* Top Stage Bar */}
        <header className="adm-auth-header">
          <a href="/" className="adm-auth-brand" aria-label="Diskominfo Purwakarta">
            <span className="adm-auth-brand-mark">
              <img src="/assets/logo-diskominfo-mark.png" alt="Logo Diskominfo Purwakarta" />
            </span>
            <span className="adm-auth-brand-word">
              Diskominfo<span className="adm-auth-brand-dot">.</span>
            </span>
          </a>

          <div className="adm-auth-top-actions">
            <a
              href="/"
              className="adm-auth-circle-btn"
              title="Kembali ke Dashboard Publik"
              aria-label="Kembali ke Dashboard Publik"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
              </svg>
            </a>
            <a
              href="https://purwakartakab.go.id"
              target="_blank"
              rel="noopener noreferrer"
              className="adm-auth-circle-btn is-solid"
              title="Website Resmi Pemkab Purwakarta"
              aria-label="Website Resmi Pemkab Purwakarta"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 3L10 14" />
                <path d="M21 3l-6.5 18-3.8-7.3L3.5 10 21 3z" />
              </svg>
            </a>
          </div>
        </header>

        {/* Center Stage with Flanking Editorial Vector Art */}
        <main className="adm-auth-body">
          <LeftEditorialIllustration />
          <RightEditorialIllustration />

          <section className="adm-auth-card" aria-label={authMode === 'login' ? 'Masuk Administrator' : 'Daftar Akun Admin'}>
            <div key={authMode} className="adm-auth-swap">
              <div className="adm-auth-head">
                <h1 className="adm-auth-title">
                  {authMode === 'login' ? (
                    <>
                      Portal
                      <br />
                      Kelola Data
                    </>
                  ) : (
                    <>
                      Daftar
                      <br />
                      Akun Admin
                    </>
                  )}
                </h1>
                <p className="adm-auth-sub">
                  {authMode === 'login'
                    ? 'Silakan masuk menggunakan email atau username admin'
                    : 'Masukkan identitas dan kode otorisasi Diskominfo'}
                </p>
              </div>

              {authMode === 'login' && loginError && (
                <div className="adm-alert is-error" role="alert">
                  {loginError}
                </div>
              )}

              {authMode === 'register' && regFeedback.text && (
                <div
                  className={`adm-alert ${regFeedback.type === 'error' ? 'is-error' : 'is-success'}`}
                  role={regFeedback.type === 'error' ? 'alert' : 'status'}
                >
                  {regFeedback.text}
                </div>
              )}

              {authMode === 'login' ? (
                <form className="adm-auth-form" onSubmit={onLoginSubmit}>
                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <MailIcon />
                    </span>
                    <input
                      id="adm-user"
                      type="text"
                      className="adm-auth-input"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      placeholder="Email atau Username"
                      aria-label="Email atau Username Administrator"
                      required
                      autoFocus
                    />
                  </div>

                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <LockIcon />
                    </span>
                    <input
                      id="adm-pass"
                      type={showPw ? 'text' : 'password'}
                      className="adm-auth-input has-trailing"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="Password Anda"
                      aria-label="Password Administrator"
                      required
                    />
                    <button
                      type="button"
                      className="adm-auth-eye"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      <EyeIcon open={showPw} />
                    </button>
                  </div>

                  {requireTotp && (
                    <div className="adm-auth-input-group">
                      <span className="adm-auth-icon">
                        <ShieldIcon />
                      </span>
                      <input
                        id="adm-totp"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        className="adm-auth-input"
                        value={totpCode}
                        onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Kode 2FA (6 digit)"
                        aria-label="Kode Verifikasi 2FA"
                        required
                        autoFocus
                      />
                    </div>
                  )}

                  <button type="submit" className="adm-auth-submit" disabled={loginBusy}>
                    {loginBusy ? 'Memverifikasi...' : 'Masuk'}
                  </button>
                </form>
              ) : (
                <form className="adm-auth-form" onSubmit={handleRegister}>
                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <UserIcon />
                    </span>
                    <input
                      id="adm-reg-name"
                      type="text"
                      className="adm-auth-input"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      autoComplete="name"
                      placeholder="Nama Lengkap"
                      aria-label="Nama Lengkap"
                      required
                      autoFocus
                    />
                  </div>

                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <MailIcon />
                    </span>
                    <input
                      id="adm-reg-user"
                      type="text"
                      className="adm-auth-input"
                      value={regUser}
                      onChange={(e) => setRegUser(e.target.value)}
                      autoComplete="username"
                      placeholder="Email atau Username"
                      aria-label="Email atau Username"
                      required
                    />
                  </div>

                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <LockIcon />
                    </span>
                    <input
                      id="adm-reg-pass"
                      type={regShowPw ? 'text' : 'password'}
                      className="adm-auth-input has-trailing"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Buat Password Kuat"
                      aria-label="Password Baru"
                      required
                    />
                    <button
                      type="button"
                      className="adm-auth-eye"
                      onClick={() => setRegShowPw((v) => !v)}
                      aria-label={regShowPw ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      <EyeIcon open={regShowPw} />
                    </button>
                  </div>

                  <div className="adm-auth-input-group">
                    <span className="adm-auth-icon">
                      <KeyIcon />
                    </span>
                    <input
                      id="adm-reg-invite"
                      type="password"
                      className="adm-auth-input"
                      value={regInvite}
                      onChange={(e) => setRegInvite(e.target.value)}
                      autoComplete="off"
                      placeholder="Kode Otorisasi Diskominfo"
                      aria-label="Kode Otorisasi Diskominfo"
                      required
                    />
                  </div>

                  <button type="submit" className="adm-auth-submit" disabled={regBusy}>
                    {regBusy ? 'Mendaftarkan...' : 'Daftar Akun'}
                  </button>
                </form>
              )}

              <p className="adm-auth-switch">
                {authMode === 'login' ? (
                  <>
                    Belum punya akun?{' '}
                    <button type="button" className="adm-auth-switch-btn" onClick={() => switchMode('register')}>
                      Daftar
                    </button>
                  </>
                ) : (
                  <>
                    Sudah punya akun?{' '}
                    <button type="button" className="adm-auth-switch-btn" onClick={() => switchMode('login')}>
                      Masuk
                    </button>
                  </>
                )}
              </p>
            </div>
          </section>
        </main>

        <footer className="adm-auth-footer">
          <span>Diskominfo Kab. Purwakarta · Akses Internal Terproteksi</span>
        </footer>
      </div>
    </div>
  );
}
