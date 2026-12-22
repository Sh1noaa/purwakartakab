import React, { useId } from 'react';

/**
 * Dekorasi vektor asimetris khusus tiap halaman Hero (tanpa grid, tanpa 4 sudut simetris):
 * - 'blue'   (Data Subdomain)  : Garis orbit sinyal diagonal + simpul alamat DNS resmi
 * - 'violet' (Katalog Aplikasi): Garis alur (flow path) kiri-atas + wireframe jendela aplikasi kanan-bawah
 * - 'green'  (Website Desa.id) : Garis kontur topografi organik Purwakarta + anotasi koordinat wilayah
 *
 * Murni SVG statis ringan (0% beban CPU/GPU) dengan gradasi pudar halus di tepi agar menyatu alami.
 */
export default function HeroBackdropArt({ themeTone = 'blue' }) {
  const uid = useId().replace(/:/g, '');

  if (themeTone === 'amber') {
    const ringGrad = `masterRing-${uid}`;
    const lineGrad = `masterLine-${uid}`;
    return (
      <svg
        className="hero-backdrop-art is-amber"
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={ringGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.38" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={lineGrad} x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#d97706" stopOpacity="0.4" />
            <stop offset="58%" stopColor="#f59e0b" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Kiri-atas: Lengkung arsip konsentris asimetris */}
        <g fill="none" stroke={`url(#${ringGrad})`} strokeLinecap="round">
          <path d="M -25 220 C 42 182, 118 134, 168 48 C 186 16, 198 -10, 206 -24" strokeWidth="1.5" />
          <path d="M -25 268 C 58 222, 146 164, 206 64 C 228 28, 242 -4, 252 -24" strokeWidth="1.2" strokeDasharray="4 7" />
        </g>

        {/* Kanan-bawah: Siluet bertumpuk lapisan arsip folder minimalis (outline tipis) */}
        <g transform="translate(950, 268) rotate(5)" fill="none">
          <path
            d="M 14 28 H 74 L 90 12 H 192 Q 208 12 208 28 V 136 Q 208 152 192 152 H 14 Q -2 152 -2 136 V 44 Q -2 28 14 28 Z"
            stroke="#f3b848"
            strokeWidth="1.45"
            fill="#fef9e7"
            fillOpacity="0.48"
          />
          <rect
            x="16"
            y="44"
            width="176"
            height="92"
            rx="12"
            stroke="#f59e0b"
            strokeOpacity="0.48"
            strokeWidth="1.2"
            strokeDasharray="4 6"
          />
        </g>

        {/* Garis aksen tipis kanan-bawah */}
        <path
          d="M 880 486 C 986 440, 1086 392, 1230 374"
          fill="none"
          stroke={`url(#${lineGrad})`}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <g transform="translate(154, 124)">
          <circle r="7.5" fill="#fef0c7" stroke="#f59e0b" strokeWidth="1.35" opacity="0.9" />
          <circle r="2.8" fill="#b45309" />
        </g>
      </svg>
    );
  }

  if (themeTone === 'violet') {
    const fadeL = `flowFadeL-${uid}`;
    const fadeR = `flowFadeR-${uid}`;
    return (
      <svg
        className="hero-backdrop-art is-violet"
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={fadeL} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.1" />
            <stop offset="55%" stopColor="#7c3aed" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={fadeR} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0" />
            <stop offset="45%" stopColor="#8b5cf6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* Kiri-atas: Garis alur sistem (rounded flow path) asimetris */}
        <path
          d="M -20 116 H 134 Q 158 116 158 140 V 186 Q 158 210 182 210 H 296"
          fill="none"
          stroke={`url(#${fadeL})`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M -20 156 H 96 Q 116 156 116 176 V 248 Q 116 268 136 268 H 230"
          fill="none"
          stroke={`url(#${fadeL})`}
          strokeWidth="1.2"
          strokeDasharray="4 6"
          strokeLinecap="round"
        />

        {/* Simpul stepper halus di jalur kiri-atas */}
        <g transform="translate(158, 142)">
          <circle r="7" fill="#ede9fe" stroke="#8b5cf6" strokeWidth="1.4" opacity="0.88" />
          <circle r="2.6" fill="#6d28d9" />
        </g>
        <g transform="translate(116, 232)">
          <circle r="5.5" fill="#f5f3ff" stroke="#a78bfa" strokeWidth="1.3" opacity="0.85" />
          <circle r="2" fill="#7c3aed" />
        </g>

        {/* Kanan-bawah: Tumpukan 2 wireframe jendela aplikasi tipis (miring halus, hanya garis stroke) */}
        <g transform="translate(918, 258) rotate(-5.5)">
          {/* Lapisan belakang tipis */}
          <rect
            x="18"
            y="-14"
            width="216"
            height="148"
            rx="16"
            fill="#f5f3ff"
            fillOpacity="0.45"
            stroke="#c4b5fd"
            strokeWidth="1.25"
            strokeDasharray="4 5"
          />
          {/* Lapisan depan utama */}
          <rect
            x="0"
            y="0"
            width="218"
            height="148"
            rx="16"
            fill="#ffffff"
            fillOpacity="0.72"
            stroke="#a78bfa"
            strokeWidth="1.4"
          />
          {/* Top bar wireframe */}
          <line x1="0" y1="30" x2="218" y2="30" stroke="#ddd6fe" strokeWidth="1.2" />
          <circle cx="18" cy="15" r="3" fill="#c4b5fd" />
          <circle cx="29" cy="15" r="3" fill="#ddd6fe" />
          <circle cx="40" cy="15" r="3" fill="#ede9fe" />
          {/* Baris modul minimalis di dalam wireframe */}
          <rect x="16" y="44" width="84" height="10" rx="5" fill="#ede9fe" />
          <rect x="16" y="64" width="186" height="24" rx="8" fill="#f5f3ff" stroke="#ddd6fe" strokeWidth="1" />
          <rect x="16" y="96" width="186" height="24" rx="8" fill="#ffffff" stroke="#e9d5ff" strokeWidth="1" />
          <circle cx="30" cy="76" r="5" fill="#c4b5fd" />
          <circle cx="30" cy="108" r="5" fill="#ddd6fe" />
          <rect x="44" y="73" width="76" height="6" rx="3" fill="#c4b5fd" opacity="0.7" />
          <rect x="44" y="105" width="96" height="6" rx="3" fill="#ddd6fe" opacity="0.9" />
        </g>

        {/* Garis lengkung pendek penghubung di kanan-atas */}
        <path
          d="M 1015 74 Q 1085 78 1138 128 T 1220 158"
          fill="none"
          stroke={`url(#${fadeR})`}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (themeTone === 'green') {
    const fadeBL = `topoBL-${uid}`;
    const fadeTR = `topoTR-${uid}`;
    return (
      <svg
        className="hero-backdrop-art is-green"
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={fadeBL} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.44" />
            <stop offset="62%" stopColor="#10b981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={fadeTR} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.42" />
            <stop offset="60%" stopColor="#10b981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Kiri-bawah: Garis kontur topografi organik wilayah Purwakarta */}
        <g fill="none" stroke={`url(#${fadeBL})`} strokeLinecap="round">
          <path d="M -30 330 C 48 318, 108 352, 168 398 C 218 436, 266 474, 286 540" strokeWidth="1.4" />
          <path d="M -30 368 C 36 360, 88 386, 138 426 C 180 460, 218 492, 234 540" strokeWidth="1.35" />
          <path d="M -30 408 C 26 402, 68 424, 106 456 C 138 484, 164 510, 178 540" strokeWidth="1.3" />
          <path d="M -30 448 C 14 446, 46 462, 74 488 C 96 508, 114 524, 124 540" strokeWidth="1.25" />
        </g>

        {/* Kanan-atas: Garis kontur topografi berpasangan secara asimetris */}
        <g fill="none" stroke={`url(#${fadeTR})`} strokeLinecap="round">
          <path d="M 910 -20 C 932 48, 976 92, 1036 124 C 1094 156, 1152 178, 1230 172" strokeWidth="1.4" />
          <path d="M 964 -20 C 984 34, 1022 72, 1074 100 C 1122 126, 1170 140, 1230 136" strokeWidth="1.35" />
          <path d="M 1018 -20 C 1034 22, 1066 52, 1108 76 C 1146 96, 1186 106, 1230 102" strokeWidth="1.3" />
          <path d="M 1074 -20 C 1086 10, 1110 34, 1144 52 C 1174 68, 1202 74, 1230 72" strokeWidth="1.25" />
        </g>

        {/* Garis aksen kecil di kiri-atas tanpa teks */}
        <g transform="translate(54, 72)" opacity="0.68">
          <line x1="0" y1="0" x2="28" y2="0" stroke="#059669" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="2.6" fill="#059669" />
        </g>
      </svg>
    );
  }

  // Default: 'blue' (Data Subdomain — Garis Orbit Sinyal Diagonal & Simpul DNS Resmi)
  const orbitGrad = `orbitBlue-${uid}`;
  const orbitDashGrad = `orbitDash-${uid}`;
  return (
    <svg
      className="hero-backdrop-art is-blue"
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={orbitGrad} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0b5cad" stopOpacity="0.12" />
          <stop offset="22%" stopColor="#3b82f6" stopOpacity="0.42" />
          <stop offset="46%" stopColor="#60a5fa" stopOpacity="0.06" />
          <stop offset="68%" stopColor="#60a5fa" stopOpacity="0.08" />
          <stop offset="86%" stopColor="#2563eb" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#0b5cad" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={orbitDashGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.34" />
          <stop offset="35%" stopColor="#60a5fa" stopOpacity="0.05" />
          <stop offset="70%" stopColor="#60a5fa" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.34" />
        </linearGradient>
      </defs>

      {/* Busur orbit sinyal utama menyapu diagonal dari kiri-bawah ke kanan-atas */}
      <path
        d="M -40 460 C 180 280, 440 120, 740 82 C 940 56, 1090 66, 1240 112"
        fill="none"
        stroke={`url(#${orbitGrad})`}
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      {/* Busur orbit sekunder putus-putus tipis (asimetris) */}
      <path
        d="M -30 132 C 130 166, 240 242, 310 356"
        fill="none"
        stroke={`url(#${orbitDashGrad})`}
        strokeWidth="1.3"
        strokeDasharray="4 7"
        strokeLinecap="round"
      />
      <path
        d="M 885 452 C 980 398, 1082 328, 1235 288"
        fill="none"
        stroke={`url(#${orbitGrad})`}
        strokeWidth="1.4"
        strokeDasharray="3 6"
        strokeLinecap="round"
      />

      {/* Simpul Jaringan Kiri-Atas (tanpa teks) */}
      <g transform="translate(132, 182)">
        <circle r="8" fill="#dbeafe" stroke="#60a5fa" strokeWidth="1.35" opacity="0.9" />
        <circle r="3" fill="#0b5cad" />
      </g>

      {/* Simpul Jaringan Kanan-Bawah (tanpa teks) */}
      <g transform="translate(1018, 368)">
        <circle r="7" fill="#dbeafe" stroke="#60a5fa" strokeWidth="1.35" opacity="0.9" />
        <circle r="2.6" fill="#0b5cad" />
      </g>
    </svg>
  );
}
