# Dashboard Data Purwakartakab.go.id

Aplikasi web analitik **Dashboard Data Purwakartakab.go.id** (Dinas Komunikasi dan Informatika Kabupaten Purwakarta) dengan antarmuka **modern minimalist light bento**, dibangun menggunakan **React (Vite)**, **Node.js (Express)**, dan **MySQL/MariaDB (Laragon + phpMyAdmin)**.

## 3 Halaman & Variasi Layout
1. **Subdomain** (`/`) — 4 kartu KPI dengan *lime badge*, grafik batang vertikal gradasi *Distribusi Subdomain per OPD* (klik batang untuk filter), kartu *Ringkasan Cepat* (gradasi *sky-lavender*), direktori terpadu `Semua / Website / Aplikasi`, serta panel *Peringkat Host per OPD*.
2. **Katalog Aplikasi** (`/katalog`) — 3 kartu KPI (termasuk *inline stacked uptime bar*), grid 3 kolom (*Audit Ketersediaan URL Mati*, *Komposisi Infrastruktur* + ring uptime, dan *Beban IP Server* yang bisa diklik), serta tabel katalog penuh dengan filter status, layanan, dan IP server.
3. **Desa.id** (`/desa`) — *Hero coverage banner* (gradasi *mint-sky* + *stacked bar* aktivasi), grid 2×2 metrik mini, grafik *donut* `Presentase Desa`, grafik batang `Presentase Kecamatan`, direktori domain `*.desa.id`, serta daftar *Skor per Kecamatan*.

## Fitur Utama
- **Floating Pill Navbar** dengan logo resmi Diskominfo & Lambang Kabupaten Purwakarta, pencarian global (*shortcut* `Ctrl+K` / `⌘K`), serta *popover* status koneksi MySQL & reset filter.
- **Multi-Select Filter Popover** (OPD / Instansi / Kecamatan) dengan pencarian cepat, pilih semua/kosongkan, dan tombol `Hanya`.
- **Export CSV** (UTF-8 BOM, langsung rapi di Excel) mengikuti filter yang aktif.
- **Salin Cepat** (*copy-to-clipboard*) untuk URL domain dan alamat IP server.
- Responsif untuk desktop, tablet, dan mobile.

## Struktur Folder
```text
Dashboard/
├── package.json              # Script utama (dev, build, start, db:seed)
├── database/
│   └── schema.sql            # Schema MySQL siap impor di phpMyAdmin
├── server/
│   ├── .env                  # Konfigurasi koneksi MySQL Laragon
│   ├── .env.example
│   └── src/
│       ├── index.js          # Server Express + static client dist
│       ├── config/db.js      # Pool koneksi mysql2
│       ├── controllers/      # Query agregasi, breakdown, & paginasi per halaman
│       ├── routes/           # REST API (/api/subdomains, /api/katalog, /api/desa)
│       └── scripts/          # seed.js & seedData.js (data sample awal)
└── client/
    ├── public/assets/        # logo-diskominfo.png, logo-diskominfo-mark.png, logo-purwakarta.png
    └── src/
        ├── components/       # TopNavBar, MultiFilterPopover, CappedBarChart, DataTableCard, CopyButton, ExportButton
        ├── pages/            # SubdomainPage, KatalogAplikasiPage, DesaPage
        ├── services/api.js   # Helper fetch API
        ├── utils/format.js   # Formatter, inisial, & Export CSV
        └── styles/           # tokens.css, layout.css, components.css, pages.css
```

## Database (Laragon & phpMyAdmin)
- **Host:** `127.0.0.1:3306` | **User:** `root` | **Password:** *(kosong)* | **Database:** `dashboard_purwakarta`
- **phpMyAdmin:** `http://localhost/phpmyadmin`
- Tabel: `opd`, `subdomains`, `katalog_aplikasi`, `desa_domains`

> Data saat ini adalah *data sample (placeholder)*. Data real dapat langsung dimasukkan/diimpor ke tabel MySQL `dashboard_purwakarta` tanpa mengubah kode aplikasi.

## Cara Menjalankan
```bash
# Development (React HMR :5173 + Express API :5000)
npm run dev

# Build & jalankan 1 server produksi (:5000)
npm run build
npm start

# Reset / seed ulang data sample
npm run db:seed
```
