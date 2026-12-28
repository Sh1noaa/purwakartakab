import React from 'react';
import { PAGES } from './TopNavBar.jsx';

const SHORT_LABELS = {
  master: 'Master',
  subdomain: 'Subdomain',
  katalog: 'Aplikasi',
  desa: 'Desa.id',
};

export default function MobileBottomNav({ activePage, onNavigate }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi cepat halaman">
      {PAGES.map((page) => {
        const isActive = activePage === page.id;
        return (
          <button
            key={page.id}
            type="button"
            className={`mobile-bnav-item ${isActive ? 'is-active' : ''}`}
            onClick={() => onNavigate(page.id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className="mobile-bnav-icon" aria-hidden="true">
              {page.icon}
            </span>
            <span className="mobile-bnav-label">{SHORT_LABELS[page.id] || page.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
