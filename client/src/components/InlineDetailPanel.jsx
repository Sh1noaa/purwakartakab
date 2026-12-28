import React from 'react';
import CopyButton from './CopyButton.jsx';
import { toReadableName, toSafeExternalUrl } from '../utils/format.js';

const PIC_SOURCE_LABEL = {
  spesifik: 'Kontak Terverifikasi',
  opd: 'Kontak Resmi Instansi',
  terdaftar: 'Kontak Terverifikasi',
  dummy: 'Belum Terverifikasi',
};

function toWhatsAppUrl(phoneRaw) {
  const digits = String(phoneRaw || '').replace(/\D+/g, '');
  if (digits.length < 9 || digits.length > 16) return null;
  let normalized = digits;
  if (normalized.startsWith('0')) {
    normalized = `62${normalized.slice(1)}`;
  } else if (!normalized.startsWith('62')) {
    return null;
  }
  return `https://wa.me/${normalized}`;
}

function hasValidValue(val) {
  const s = String(val || '').trim();
  return Boolean(s && s !== '-');
}

/**
 * Panel detail inline (BUKAN popup dan BUKAN redirect) untuk menampilkan informasi lengkap
 * sebuah subdomain / aplikasi / desa / instansi beserta data PIC pengelolanya.
 */
export function InlineWebsiteDetail({
  title,
  subtitle,
  domain,
  badges = [],
  metaItems = [],
  description,
  catatan,
  pic,
  onClose,
}) {
  const safeHref = toSafeExternalUrl(domain);
  const isUnverified = pic?.picSource === 'dummy';
  const picName = isUnverified ? 'Pengelola Resmi Instansi / Desa' : (pic?.picNama || 'Belum ditetapkan');
  const picSourceText = PIC_SOURCE_LABEL[pic?.picSource] || 'Penanggung Jawab (PIC)';

  return (
    <div className="inline-detail-panel" role="region" aria-label={`Informasi lengkap ${title || domain}`}>
      <div className="inline-detail-top">
        <div className="inline-detail-heading">
          <div className="inline-detail-badges">
            {badges.map((b, i) => (
              <span key={i} className={b.className}>
                {b.dot && <span className="badge-dot" />}
                {b.label}
              </span>
            ))}
          </div>
          <h3 className="inline-detail-title">{title}</h3>
          {subtitle && <p className="inline-detail-sub">{subtitle}</p>}
        </div>

        <div className="inline-detail-actions">
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-soft btn-sm inline-detail-open"
            >
              Kunjungi Website ↗
            </a>
          )}
          {domain && <CopyButton text={domain} label={`Salin ${domain}`} showText={true} />}
          {onClose && (
            <button
              type="button"
              className="inline-detail-close"
              onClick={onClose}
              aria-label="Tutup informasi detail"
              title="Tutup detail"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="inline-detail-body">
        {/* Kiri: Informasi Website & Instansi */}
        <div className="inline-detail-info">
          {description && <p className="inline-detail-desc">{description}</p>}

          <dl className="inline-meta-grid">
            {metaItems.map((item) => (
              <div key={item.label} className="inline-meta-item">
                <dt>{item.label}</dt>
                <dd className={item.mono ? 'tbl-mono' : ''}>{item.value || '-'}</dd>
              </div>
            ))}
          </dl>

          {catatan && (
            <div className="inline-detail-note">
              <strong>Catatan:</strong> {catatan}
            </div>
          )}
        </div>

        {/* Kanan: Kartu PIC (Penanggung Jawab) */}
        <aside className="inline-pic-box" aria-label="Informasi Penanggung Jawab (PIC)">
          <div className="inline-pic-head">
            <span className="inline-pic-eyebrow">Penanggung Jawab / Kontak (PIC)</span>
            <span className={`inline-pic-tag ${pic?.picSource === 'dummy' ? 'is-dummy' : 'is-verified'}`}>
              {picSourceText}
            </span>
          </div>

          <div className="inline-pic-person">
            <span className="inline-pic-avatar" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8.5" r="4" />
                <path d="M4.5 20c1.4-3.6 4.1-5.5 7.5-5.5s6.1 1.9 7.5 5.5" />
              </svg>
            </span>
            <div className="inline-pic-identity">
              <strong className="inline-pic-name">{picName}</strong>
              <span className="inline-pic-role">{pic?.picJabatan || 'Pengelola Layanan Digital'}</span>
            </div>
          </div>

          <div className="inline-pic-contacts">
            {isUnverified ? (
              <p className="inline-pic-unverified-note">
                Nomor kontak langsung pengelola sedang dalam pemutakhiran data. Untuk koordinasi resmi, hubungi{' '}
                <strong>Diskominfo Kab. Purwakarta</strong> melalui{' '}
                <a href="https://diskominfo.purwakartakab.go.id" target="_blank" rel="noopener noreferrer">
                  diskominfo.purwakartakab.go.id ↗
                </a>
                .
              </p>
            ) : (
              <>
                <div className="inline-pic-contact-row">
                  <span className="inline-pic-contact-label">Kontak / WA</span>
                  <span className="inline-pic-contact-val">
                    {hasValidValue(pic?.picKontak) ? (
                      <>
                        <span>{pic.picKontak}</span>
                        {toWhatsAppUrl(pic.picKontak) && (
                          <a
                            href={toWhatsAppUrl(pic.picKontak)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-pic-wa-link"
                            title={`Hubungi ${picName} via WhatsApp`}
                          >
                            WhatsApp ↗
                          </a>
                        )}
                        <CopyButton text={pic.picKontak} label={`Salin nomor ${pic.picKontak}`} />
                      </>
                    ) : (
                      <span className="inline-pic-empty">Belum tersedia</span>
                    )}
                  </span>
                </div>
                <div className="inline-pic-contact-row">
                  <span className="inline-pic-contact-label">Email</span>
                  <span className="inline-pic-contact-val">
                    {hasValidValue(pic?.picEmail) ? (
                      <>
                        <span className="inline-pic-email">{pic.picEmail}</span>
                        <CopyButton text={pic.picEmail} label={`Salin email ${pic.picEmail}`} />
                      </>
                    ) : (
                      <span className="inline-pic-empty">Belum tersedia</span>
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * Panel inline profil instansi/OPD saat user mengklik 1 OPD pada grafik, logo dinas, atau daftar dinas.
 * Menampilkan info instansi, PIC, Website Utama, serta daftar aplikasi-aplikasi lainnya di bawahnya.
 */
export function InlineOpdProfileCard({ opd, items = [], loadingItems = false, onClose }) {
  if (!opd) return null;
  const readableName = toReadableName(opd.label || opd.namaOpd);

  const mainWebsites = items.filter((r) => r.keterangan === 'WEBSITE');
  const appServices = items.filter((r) => r.keterangan !== 'WEBSITE');
  const mainDomain = mainWebsites[0]?.domainName || opd.mainDomain;
  const mainHref = mainDomain ? toSafeExternalUrl(mainDomain) : null;

  return (
    <section className="bento-card opd-inline-card" aria-label={`Profil instansi ${readableName}`}>
      <InlineWebsiteDetail
        title={readableName}
        subtitle={`${opd.singkatan ? `${opd.singkatan} · ` : ''}Kategori ${toReadableName((opd.kategori || 'OPD').replace(/_/g, ' '))}`}
        domain={mainDomain}
        badges={[
          { label: 'Informasi Dinas / Instansi', className: 'badge-blue' },
          { label: `${opd.totalWebsite ?? mainWebsites.length} Website Utama`, className: 'badge-cat is-web' },
          { label: `${opd.totalAplikasi ?? appServices.length} Aplikasi`, className: 'badge-cat is-app' },
        ]}
        metaItems={[
          { label: 'Website Utama', value: mainDomain || 'Belum terdaftar', mono: true },
          { label: 'Singkatan', value: opd.singkatan || '-' },
          { label: 'Total Alamat Web', value: `${opd.count ?? opd.totalItem ?? items.length} alamat terdaftar` },
          { label: 'Alamat Kantor', value: opd.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat' },
        ]}
        pic={{
          picNama: opd.picNama,
          picJabatan: opd.picJabatan,
          picKontak: opd.picKontak,
          picEmail: opd.picEmail,
          picSource: opd.picSource,
        }}
        onClose={onClose}
      />

      {/* Bagian Website Utama & Daftar Aplikasi Milik Instansi */}
      <div className="opd-services-wrap">
        <div className="opd-service-block">
          <div className="opd-service-head">
            <span className="opd-service-title">Website Utama</span>
            <span className="badge-cat is-web">{mainDomain ? '1 Website' : 'Belum ada'}</span>
          </div>
          {mainDomain ? (
            <div className="opd-main-web-row">
              <div className="opd-main-web-info">
                <strong className="tbl-mono opd-main-web-domain">{mainDomain}</strong>
                <span className="opd-main-web-desc">
                  {mainWebsites[0]?.namaLayanan || `Portal resmi ${readableName}`}
                </span>
              </div>
              <div className="opd-main-web-actions">
                {mainHref && (
                  <a
                    href={mainHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill-dark btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    Buka Website ↗
                  </a>
                )}
                <CopyButton text={mainDomain} label={`Salin ${mainDomain}`} showText={true} />
              </div>
            </div>
          ) : (
            <p className="opd-service-empty">Website utama belum terdaftar untuk instansi ini.</p>
          )}
        </div>

        <div className="opd-service-block">
          <div className="opd-service-head">
            <span className="opd-service-title">Aplikasi &amp; Layanan Lainnya</span>
            <span className="badge-cat is-app">
              {loadingItems ? 'Memuat...' : `${appServices.length} Aplikasi`}
            </span>
          </div>

          {loadingItems ? (
            <p className="opd-service-empty">Memuat daftar aplikasi...</p>
          ) : appServices.length === 0 ? (
            <p className="opd-service-empty">Belum ada subdomain aplikasi tambahan untuk instansi ini.</p>
          ) : (
            <ul className="opd-apps-grid" role="list">
              {appServices.map((app) => {
                const appHref = toSafeExternalUrl(app.domainName);
                return (
                  <li key={app.id} className="opd-app-item">
                    <div className="opd-app-meta">
                      <strong className="opd-app-name" title={app.namaLayanan || app.domainName}>
                        {app.namaLayanan || app.domainName}
                      </strong>
                      <span className="tbl-mono opd-app-domain" title={app.domainName}>
                        {app.domainName}
                      </span>
                    </div>
                    <div className="opd-app-actions">
                      {appHref && (
                        <a
                          href={appHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opd-app-open"
                          title={`Kunjungi ${app.domainName}`}
                        >
                          Buka ↗
                        </a>
                      )}
                      <CopyButton text={app.domainName} label={`Salin ${app.domainName}`} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
