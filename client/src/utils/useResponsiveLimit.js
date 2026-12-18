import { useState, useEffect } from 'react';

/**
 * Mengembalikan jumlah baris tabel per halaman sesuai ukuran layar:
 * - Desktop (> 820px): 25 baris
 * - Mobile (<= 820px): 6 baris agar pengguna HP tidak lelah scroll
 */
export function useResponsiveLimit(desktopLimit = 25, mobileLimit = 6, breakpoint = 820) {
  const [limit, setLimit] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= breakpoint ? mobileLimit : desktopLimit
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const sync = () => setLimit(mq.matches ? mobileLimit : desktopLimit);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [desktopLimit, mobileLimit, breakpoint]);

  return limit;
}
