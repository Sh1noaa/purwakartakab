import React, { useState, useRef, useEffect } from 'react';

export default function CopyButton({ text, label = 'Salin alamat', showText = false, className = '' }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'copied' | 'failed'
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!text || text === '-') return;

    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    setStatus(ok ? 'copied' : 'failed');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus('idle'), ok ? 1500 : 2200);
  };

  if (!text || text === '-') return null;

  const isCopied = status === 'copied';
  const isFailed = status === 'failed';

  return (
    <>
      <button
        type="button"
        className={`copy-btn ${isCopied ? 'is-copied' : ''} ${isFailed ? 'is-failed' : ''} ${className}`.trim()}
        onClick={handleCopy}
        title={isCopied ? 'Berhasil disalin!' : isFailed ? 'Gagal menyalin, salin manual' : label}
        aria-label={isCopied ? 'Berhasil disalin' : isFailed ? 'Gagal menyalin' : label}
      >
        {isCopied ? (
          <>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {showText && <span>Disalin</span>}
          </>
        ) : isFailed ? (
          <>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
            </svg>
            {showText && <span>Gagal salin</span>}
          </>
        ) : (
          <>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            {showText && <span>Salin</span>}
          </>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {isCopied ? 'Berhasil disalin ke papan klip' : isFailed ? 'Gagal menyalin ke papan klip' : ''}
      </span>
    </>
  );
}
