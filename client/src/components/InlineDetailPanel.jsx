import React from 'react';
import CopyButton from './CopyButton.jsx';
import { getInitials, toReadableName, toSafeExternalUrl } from '../utils/format.js';

const PIC_SOURCE_LABEL = {
  spesifik: 'Kontak Pengelola Website',
  opd: 'Kontak Pengelola Instansi',
  terdaftar: 'Kontak Terdaftar',
  dummy: 'Kontak Layanan (Dummy)',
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
  const picName = pic?.picNama || 'Belum ditetapkan';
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
              {getInitials(picName)}
            </span>
            <div className="inline-pic-identity">
              <strong className="inline-pic-name">{picName}</strong>
              <span className="inline-pic-role">{pic?.picJabatan || 'Pengelola Layanan Digital'}</span>
            </div>
          </div>

          <div className="inline-pic-contacts">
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
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * Panel inline profil instansi/OPD saat user mengklik 1 OPD pada grafik atau urutan dinas.
 */
export function InlineOpdProfileCard({ opd, onClose }) {
  if (!opd) return null;
  const readableName = toReadableName(opd.label || opd.namaOpd);
  return (
    <section className="bento-card opd-inline-card" aria-label={`Profil instansi ${readableName}`}>
      <InlineWebsiteDetail
        title={readableName}
        subtitle={`${opd.singkatan ? `${opd.singkatan} · ` : ''}Kategori ${toReadableName((opd.kategori || 'OPD').replace(/_/g, ' '))}`}
        domain={opd.mainDomain}
        badges={[
          { label: 'Informasi Dinas / Instansi', className: 'badge-blue' },
          { label: `${opd.totalWebsite ?? 0} Website Utama`, className: 'badge-cat is-web' },
          { label: `${opd.totalAplikasi ?? 0} Aplikasi`, className: 'badge-cat is-app' },
        ]}
        metaItems={[
          { label: 'Website Utama', value: opd.mainDomain || 'Belum terdaftar', mono: true },
          { label: 'Singkatan', value: opd.singkatan || '-' },
          { label: 'Total Alamat Web', value: `${opd.count ?? opd.totalItem ?? 0} alamat terdaftar` },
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
    </section>
  );
}
