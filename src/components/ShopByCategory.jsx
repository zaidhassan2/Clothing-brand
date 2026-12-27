import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CATEGORIES } from '../data/catalog.js';
import AssetFrame from './AssetFrame.jsx';

const THUMBS = {
  'men:T-shirts': '11', 'men:Shirts': '02', 'men:Jeans': '09', 'men:Kurta': '03', 'men:Waistcoat': '10',
  'women:Sweaters': '05', 'women:Jeans': '13', 'women:Trousers': '06', 'women:Skirts': '14', 'women:Kurti': '04',
  'boys:Hoodies': '07', 'boys:Kurta': '15',
  'girls:Frocks': '08', 'girls:Party Dresses': '16',
};

export default function ShopByCategory({
  activeCategory,
  onToggleCategory,
  onSubItemClick,
  reducedMotion,
  sectionRef,
}) {
  const [kidsTab, setKidsTab] = useState('boys');
  const drawerRef = useRef(null);
  const drawerContentRef = useRef(null);
  const prevOpenRef = useRef(null);

  const selectedCategory = CATEGORIES.find((c) => c.id === activeCategory) || null;
  const activeGroups = selectedCategory
    ? selectedCategory.tabs
      ? selectedCategory.tabs.find((t) => t.id === kidsTab)?.groups || []
      : selectedCategory.groups || []
    : [];

  useLayoutEffect(() => {
    const drawerEl = drawerRef.current;
    const contentEl = drawerContentRef.current;
    if (!drawerEl) return;

    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = activeCategory;

    if (!activeCategory) return;

    if (reducedMotion) {
      gsap.fromTo(
        drawerEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.22, clearProps: 'opacity' }
      );
      return;
    }

    if (!wasOpen) {
      gsap.fromTo(
        drawerEl,
        { opacity: 0, y: -10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          ease: 'power3.out',
          clearProps: 'y',
        }
      );
    } else if (contentEl) {
      gsap.fromTo(
        contentEl,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          ease: 'power2.out',
          clearProps: 'y',
        }
      );
    }
  }, [activeCategory, kidsTab, reducedMotion]);

  useEffect(() => {
    if (activeCategory !== 'kids') return;
    setKidsTab('boys');
  }, [activeCategory]);

  return (
    <section
      id="shop-by-category"
      ref={sectionRef}
      className="category-section"
      aria-labelledby="category-section-heading"
    >
      <div className="section-header-row">
        <div>
          <p className="eyebrow muted">Browse</p>
          <h2 id="category-section-heading" className="section-heading">
            Shop by category
          </h2>
        </div>
        <p className="eyebrow muted section-header-note">
          Select a collection to open categories
        </p>
      </div>

      <div className="category-grid">
        {CATEGORIES.map((category) => {
          const isOpen = activeCategory === category.id;
          const isKids = category.id === 'kids';

          return (
            <button
              key={category.id}
              type="button"
              className={`category-panel${isOpen ? ' is-open' : ''}`}
              aria-expanded={isOpen}
              aria-controls={`category-drawer-${category.id}`}
              onClick={() => onToggleCategory(category.id)}
            >
              <div
                className={`category-media${isKids ? ' category-media--pair' : ''}`}
              >
                {category.models.map((model) => (
                  <div key={model.file} className="category-model-slot">
                    <AssetFrame
                      file={model.file}
                      alt={model.alt}
                      variant="model"
                      label={model.file.replace('.webp', '').replace('model-', '')}
                    />
                  </div>
                ))}
              </div>

              <div className="category-panel-footer">
                <h3 className="category-panel-title">{category.title}</h3>
                <span className="eyebrow category-panel-cta">
                  {isOpen ? 'Close' : 'Explore'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedCategory && (
        <div
          ref={drawerRef}
          id={`category-drawer-${selectedCategory.id}`}
          className="category-drawer"
          role="region"
          aria-label={`${selectedCategory.title} subcategories`}
        >
          <div className="category-drawer-top">
            <div className="category-drawer-heading-group">
              <span className="eyebrow muted">Collection</span>
              <h3 className="category-drawer-title">{selectedCategory.title}</h3>

              {selectedCategory.tabs && (
                <div
                  className="category-tabs"
                  role="tablist"
                  aria-label="Kids subcategories"
                >
                  {selectedCategory.tabs.map((tab) => {
                    const selected = kidsTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className={`category-tab${selected ? ' is-selected' : ''}`}
                        onClick={() => setKidsTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="hang-back-btn"
              onClick={() => onToggleCategory(selectedCategory.id)}
            >
              Close
            </button>
          </div>

          <div ref={drawerContentRef} className="category-columns">
            {activeGroups.map((group) => (
              <div key={group.title} className="category-col">
                <h4 className="eyebrow category-col-title">{group.title}</h4>
                <ul className="category-list">
                  {group.items.map((item) => (
                    <li key={item}>
                      <button
                        type="button"
                        className="category-item-link"
                        onClick={() =>
                          onSubItemClick(
                            selectedCategory.id === 'kids'
                              ? `${kidsTab === 'boys' ? 'Boys' : 'Girls'} — ${item}`
                              : `${selectedCategory.title} — ${item}`
                          )
                        }
                      >
                        <span>
                          {THUMBS[`${selectedCategory.id === 'kids' ? kidsTab : selectedCategory.id}:${item}`] && (
                            <img
                              className="category-thumb"
                              alt=""
                              src={`/images/rail-${THUMBS[`${selectedCategory.id === 'kids' ? kidsTab : selectedCategory.id}:${item}`]}.webp`}
                            />
                          )}
                          {item}
                        </span>
                        <span className="category-item-hint">Coming soon</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
