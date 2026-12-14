import React, { useState, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

export default function InfoTip({ text, label = 'Penjelasan istilah' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const updatePos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const tipWidth = 236;
      const margin = 12;
      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.max(
        margin + tipWidth / 2,
        Math.min(window.innerWidth - margin - tipWidth / 2, centerX)
      );
      const placeBelow = rect.top < 110;
      setCoords({
        left: clampedX,
        top: placeBelow ? rect.bottom + 8 : rect.top - 8,
        placeBelow,
      });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [open]);

  return (
    <span
      className="infotip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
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
      {open &&
        coords &&
        createPortal(
          <span
            className={`infotip-box is-portal ${coords.placeBelow ? 'is-below' : 'is-above'}`}
            role="tooltip"
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
            }}
          >
            {text}
          </span>,
          document.body
        )}
    </span>
  );
}
