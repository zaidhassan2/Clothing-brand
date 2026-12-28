import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SITE_CONFIG } from '../config.js';

const NAV_ITEMS = [
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
];

export default function Header({
  toteCount,
  badgeBumpKey,
  reducedMotion,
  activeCategory,
  onSelectCategory,
  onToteClick,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const badgeRef = useRef(null);
  const prevBumpRef = useRef(badgeBumpKey);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (badgeBumpKey === prevBumpRef.current) return;
    prevBumpRef.current = badgeBumpKey;
    if (!badgeRef.current || reducedMotion) return;

    gsap.fromTo(
      badgeRef.current,
      { scale: 1 },
      {
        scale: 1.4,
        duration: 0.16,
        ease: 'power2.out',
        yoyo: true,
        repeat: 1,
        clearProps: 'transform',
      }
    );
  }, [badgeBumpKey, reducedMotion]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNav = (id) => {
    setMenuOpen(false);
    if (onSelectCategory) onSelectCategory(id);
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <a href="#home" className="brand-link">
          {SITE_CONFIG.brandName}
        </a>

        <nav className="header-nav" aria-label="Main categories">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="header-nav-link"
              aria-current={activeCategory === item.id ? 'true' : undefined}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="tote-indicator"
            onClick={onToteClick}
            aria-label={`Tote, ${toteCount} ${toteCount === 1 ? 'item' : 'items'}`}
          >
            <span>Tote</span>
            <span ref={badgeRef} className="tote-badge">
              {toteCount}
            </span>
          </button>

          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-menu"
          aria-label="Mobile categories"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mobile-menu-link"
              onClick={() => handleNav(item.id)}
              style={{
                background: 'none',
                borderLeft: 0,
                borderRight: 0,
                borderTop: 0,
                width: '100%',
                textAlign: 'left',
              }}
            >
              <span>{item.label}</span>
              <span className="eyebrow muted">Explore</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
