import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from './config.js';
import Header from './components/Header.jsx';
import Banner from './components/Banner.jsx';
import Collection from './components/Collection.jsx';
import ClothesRail from './components/ClothesRail.jsx';
import ShopByCategory from './components/ShopByCategory.jsx';
import ShopTheLook from './components/ShopTheLook.jsx';
import Footer from './components/Footer.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import { useReducedMotion } from './hooks/useReducedMotion.js';

export default function App() {
  const reducedMotion = useReducedMotion();
  const [cursorLabel, setCursorLabel] = useState(null);
  const [addedIds, setAddedIds] = useState(() => new Set());
  const [toteItems, setToteItems] = useState([]);
  const [badgeBumpKey, setBadgeBumpKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const railSectionRef = useRef(null);
  const categorySectionRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    document.title = SITE_CONFIG.brandName;
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleGarmentAdded = useCallback((garmentId, size) => {
    setAddedIds((prev) => {
      const next = new Set(prev);
      next.add(garmentId);
      return next;
    });
    setToteItems((prev) => [...prev, { garmentId, size }]);
    setBadgeBumpKey((k) => k + 1);
  }, []);

  const handleMultipleGarmentsAdded = useCallback((items) => {
    if (!items || items.length === 0) return;
    setAddedIds((prev) => {
      const next = new Set(prev);
      items.forEach(({ garmentId }) => next.add(garmentId));
      return next;
    });
    setToteItems((prev) => [...prev, ...items]);
    setBadgeBumpKey((k) => k + 1);
  }, []);

  const handleSelectCategoryFromNav = useCallback(
    (categoryId) => {
      setActiveCategory(categoryId);
      categorySectionRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion]
  );

  const handleToggleCategory = useCallback((categoryId) => {
    setActiveCategory((prev) => (prev === categoryId ? null : categoryId));
  }, []);

  const handleSubItemClick = useCallback(
    (label) => {
      showToast(`${label} — Coming soon`);
    },
    [showToast]
  );

  const handleToteClick = useCallback(() => {
    const count = toteItems.length;
    showToast(
      count === 0
        ? 'Your tote is empty'
        : `${count} ${count === 1 ? 'piece' : 'pieces'} in your tote`
    );
  }, [toteItems.length, showToast]);

  return (
    <>
      <CustomCursor label={cursorLabel} reducedMotion={reducedMotion} />

      <Header
        toteCount={toteItems.length}
        badgeBumpKey={badgeBumpKey}
        reducedMotion={reducedMotion}
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategoryFromNav}
        onToteClick={handleToteClick}
      />

      <main>
        <Banner reducedMotion={reducedMotion} />

        <ClothesRail
          sectionRef={railSectionRef}
          reducedMotion={reducedMotion}
          addedIds={addedIds}
          onGarmentAdded={handleGarmentAdded}
          onCursorChange={setCursorLabel}
        />

        <Collection addedIds={addedIds} onGarmentAdded={handleGarmentAdded} />

        <ShopByCategory
          sectionRef={categorySectionRef}
          activeCategory={activeCategory}
          onToggleCategory={handleToggleCategory}
          onSubItemClick={handleSubItemClick}
          reducedMotion={reducedMotion}
        />

        <ShopTheLook
          reducedMotion={reducedMotion}
          addedIds={addedIds}
          onGarmentAdded={handleGarmentAdded}
          onMultipleGarmentsAdded={handleMultipleGarmentsAdded}
          onCursorChange={setCursorLabel}
        />
      </main>

      <Footer
        onSelectCategory={handleSelectCategoryFromNav}
        onPlaceholderLink={showToast}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
