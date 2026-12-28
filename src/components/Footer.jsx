import React from 'react';
import { SITE_CONFIG } from '../config.js';

const FOOTER_CATEGORIES = [
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
];

export default function Footer({ onSelectCategory, onPlaceholderLink }) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand-col">
          <a href="#home" className="footer-brand-wordmark">
            {SITE_CONFIG.brandName}
          </a>
          <p className="footer-meta">{SITE_CONFIG.location}</p>
        </div>

        <div className="footer-col">
          <h2 className="eyebrow footer-col-title">Shop</h2>
          <ul className="footer-list">
            {FOOTER_CATEGORIES.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onSelectCategory(item.id)}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="eyebrow footer-col-title">Contact</h2>
          <ul className="footer-list">
            <li>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="footer-link"
                onClick={(event) => {
                  event.preventDefault();
                  onPlaceholderLink('Contact details — coming soon');
                }}
              >
                {SITE_CONFIG.email}
              </a>
            </li>
            <li>
              <span className="footer-meta">{SITE_CONFIG.phone}</span>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="eyebrow footer-col-title">Social</h2>
          <ul className="footer-list">
            {SITE_CONFIG.socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  className="footer-link"
                  onClick={(event) => {
                    event.preventDefault();
                    onPlaceholderLink(`${social.label} — coming soon`);
                  }}
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span className="eyebrow muted">
          &copy; {year} {SITE_CONFIG.brandName}. All rights reserved.
        </span>
      </div>
    </footer>
  );
}
