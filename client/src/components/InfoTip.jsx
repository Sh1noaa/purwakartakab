import React, { useState } from 'react';

export default function InfoTip({ text, label = 'Penjelasan istilah' }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="infotip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="infotip-btn"
        aria-label={`${label}: ${text}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        ?
      </button>
      {open && (
        <span className="infotip-box" role="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
