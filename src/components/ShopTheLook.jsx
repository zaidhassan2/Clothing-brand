import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { formatPrice } from '../config.js';
import { GARMENTS_BY_ID, LOOK_KITS, SHARED_ASSETS } from '../data/catalog.js';
import {
  getWornImages,
  TRY_ON_IDS_BY_KIT,
  WORN_IMAGES_BY_GARMENT,
} from '../data/wornLooks.js';
import AssetFrame from './AssetFrame.jsx';
import Turntable from './Turntable.jsx';
import { ToteBackLayer, ToteFrontLayer, useToteAssetStatus } from './ToteVisual.jsx';

const NUMBER_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four'];
const DRAG_THRESHOLD = 7;
const KIT_COUNT = LOOK_KITS.length;

function CrossFadeModelFace({ file, fallbackFile, alt, label, reducedMotion }) {
  const [activeFile, setActiveFile] = useState(file);
  const [prevFile, setPrevFile] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (file === activeFile) return undefined;
    if (timerRef.current) window.clearTimeout(timerRef.current);

    if (reducedMotion) {
      setPrevFile(null);
      setActiveFile(file);
      return undefined;
    }

    setPrevFile(activeFile);
    setActiveFile(file);
    timerRef.current = window.setTimeout(() => {
      setPrevFile(null);
    }, 360);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [file, activeFile, reducedMotion]);

  const handleStatusChange = useCallback(
    (status) => {
      if (status === 'error' && fallbackFile && activeFile !== fallbackFile) {
        setPrevFile(null);
        setActiveFile(fallbackFile);
      }
    },
    [activeFile, fallbackFile]
  );

  return (
    <div className="look-model-crossfade">
      {prevFile && (
        <div className="look-model-crossfade-prev" aria-hidden="true">
          <AssetFrame file={prevFile} alt="" variant="model" label={label} />
        </div>
      )}
      <div
        key={activeFile}
        className={`look-model-crossfade-curr${prevFile && !reducedMotion ? ' is-fading-in' : ''}`}
      >
        <AssetFrame
          file={activeFile}
          alt={alt}
          variant="model"
          label={label}
          onStatusChange={handleStatusChange}
        />
      </div>
    </div>
  );
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function wrapIndex(index, length) {
  return ((index % length) + length) % length;
}

function getPieceHeading(count, seenOn) {
  const word = NUMBER_WORDS[count] || String(count);
  const noun = count === 1 ? 'piece' : 'pieces';
  return `${word} ${noun}, seen on ${seenOn}`;
}

export default function ShopTheLook({
  reducedMotion,
  addedIds,
  onGarmentAdded,
  onMultipleGarmentsAdded,
  onCursorChange,
}) {
  const carouselRef = useRef(null);
  const modelItemRefs = useRef([]);
  const modelCard3dRefs = useRef([]);
  const panelRef = useRef(null);
  const miniSlotRefs = useRef({});
  const toteBackRef = useRef(null);
  const toteFrontRef = useRef(null);
  const flyingRefs = useRef({});

  const toteStatus = useToteAssetStatus();

  const [activeIndex, setActiveIndex] = useState(0);
  const [backViewByKit, setBackViewByKit] = useState({});
  const [tryOnIdByKit, setTryOnIdByKit] = useState(() => {
    const map = {};
    LOOK_KITS.forEach((kit) => {
      map[kit.id] = kit.garmentIds[0];
    });
    return map;
  });
  const [sizeByGarmentId, setSizeByGarmentId] = useState(() => {
    const map = {};
    LOOK_KITS.forEach((kit) => {
      kit.garmentIds.forEach((gid) => {
        const g = GARMENTS_BY_ID[gid];
        if (g) map[gid] = g.defaultSize;
      });
    });
    return map;
  });
  const [addingIds, setAddingIds] = useState(() => new Set());
  const [kitAdding, setKitAdding] = useState(false);
  const [flyingItems, setFlyingItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isTurningCenter, setIsTurningCenter] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  // Endless carousel state
  const dragRef = useRef({
    position: 0,
    targetPosition: 0,
    dragging: false,
    pointerId: null,
    startX: 0,
    startPos: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
    hoverTarget: null, // 'carousel' | 'center' | 'side' | null
    motionAmount: 0,
  });

  // Centre model sideways turn state
  const turnRef = useRef({
    dragging: false,
    pointerId: null,
    startX: 0,
    startRot: 0,
    rotationY: 0,
    startIsBack: false,
  });

  const [missingWornFiles, setMissingWornFiles] = useState(() => new Set());

  const activeKit = LOOK_KITS[activeIndex];
  const kitGarments = useMemo(
    () => activeKit.garmentIds.map((id) => GARMENTS_BY_ID[id]).filter(Boolean),
    [activeKit]
  );
  const tryOnGarments = useMemo(() => {
    const ids = TRY_ON_IDS_BY_KIT[activeKit.id] || activeKit.garmentIds;
    return ids
      .map((id) => GARMENTS_BY_ID[id])
      .filter((g) => {
        if (!g) return false;
        const [front] = getWornImages(g.id);
        return !missingWornFiles.has(front);
      });
  }, [activeKit, missingWornFiles]);

  // Preload all model front/back images and worn try-on images so nothing flashes
  useEffect(() => {
    let cancelled = false;
    const files = new Set();
    LOOK_KITS.forEach((kit) => {
      files.add(kit.frontImage);
      files.add(kit.backImage);
    });
    Object.values(WORN_IMAGES_BY_GARMENT).forEach(([front, back]) => {
      if (front) files.add(front);
      if (back) files.add(back);
    });
    files.forEach((file) => {
      const img = new window.Image();
      img.onerror = () => {
        if (cancelled) return;
        setMissingWornFiles((prev) => {
          if (prev.has(file)) return prev;
          const next = new Set(prev);
          next.add(file);
          return next;
        });
      };
      img.src = `/images/${file}`;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const originalTotal = useMemo(
    () => kitGarments.reduce((sum, g) => sum + g.price, 0),
    [kitGarments]
  );
  const kitPrice = Math.max(0, originalTotal - activeKit.kitDiscount);
  const allKitAdded = kitGarments.every((g) => addedIds.has(g.id));
  const anyKitAdding = kitAdding || kitGarments.some((g) => addingIds.has(g.id));

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setFinePointer(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const syncCursor = useCallback(() => {
    if (!finePointer) {
      onCursorChange(null);
      return;
    }
    const target = dragRef.current.hoverTarget;
    if (target === 'center') onCursorChange('TURN');
    else if (target === 'side') onCursorChange('VIEW');
    else if (target === 'carousel') onCursorChange('DRAG');
    else onCursorChange(null);
  }, [finePointer, onCursorChange]);

  const getSpacing = useCallback(() => {
    if (viewportWidth < 520) return 126;
    if (viewportWidth < 960) return 164;
    const stageWidth = carouselRef.current?.clientWidth || 640;
    return clamp(Math.round(stageWidth * 0.34), 196, 250);
  }, [viewportWidth]);

  // Apply continuous endless ring layout along the same floor line
  // At rest: side models are 50% size, fully opaque (1) and sharp (0px blur).
  // While moving: blur & fade side models proportionally to motionAmount.
  const applyModelPositions = useCallback(
    (position, motionAmount = 0) => {
      const spacing = getSpacing();

      LOOK_KITS.forEach((_, index) => {
        const el = modelItemRefs.current[index];
        if (!el) return;

        let delta = ((index - position) % KIT_COUNT + KIT_COUNT) % KIT_COUNT;
        if (delta > KIT_COUNT / 2) delta -= KIT_COUNT;
        const absDelta = Math.abs(delta);

        const x = delta * spacing;
        // Small walking-past step bounce while in motion; 0 at rest so all feet share the floor line
        const stepBounce = reducedMotion
          ? 0
          : -Math.sin(Math.min(absDelta, 1) * Math.PI) * 14 * motionAmount;

        // Centre = 1.0, immediate side models = 0.5
        const scale =
          absDelta <= 1
            ? 1 - 0.5 * absDelta
            : Math.max(0.36, 0.5 - 0.14 * (absDelta - 1));

        // Hide the opposite 4th model cleanly behind the centre model
        let opacity = 1;
        if (absDelta > 1.2) {
          opacity = clamp(1 - (absDelta - 1.2) * 2.2, 0, 1);
        } else if (!reducedMotion && motionAmount > 0.01) {
          opacity = 1 - 0.45 * motionAmount * Math.min(absDelta, 1);
        }

        const blur =
          reducedMotion || motionAmount <= 0.01
            ? 0
            : Math.min(3.2, Math.min(absDelta, 1.2) * 2.8 * motionAmount);

        const z = -absDelta * 140;
        const zIndex = Math.round(100 - absDelta * 30);

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${stepBounce.toFixed(2)}px, ${z.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        el.style.setProperty('--step-lift', `${(-stepBounce).toFixed(2)}px`);
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = absDelta > 1.35 ? 'none' : 'auto';
      });
    },
    [getSpacing, reducedMotion]
  );

  // Animate smoothly to targetPosition when active model changes
  useLayoutEffect(() => {
    const d = dragRef.current;
    if (d.dragging) return;

    const targetPos = d.targetPosition;
    if (reducedMotion) {
      d.position = targetPos;
      d.motionAmount = 0;
      applyModelPositions(targetPos, 0);
      return;
    }

    const startPos = d.position;
    if (Math.abs(targetPos - startPos) < 0.001) {
      d.position = targetPos;
      d.motionAmount = 0;
      applyModelPositions(targetPos, 0);
      return;
    }

    const proxy = { t: 0 };
    const tween = gsap.to(proxy, {
      t: 1,
      duration: 0.62,
      ease: 'power3.out',
      onUpdate: () => {
        const pos = startPos + (targetPos - startPos) * proxy.t;
        const motion = Math.sin(proxy.t * Math.PI);
        d.position = pos;
        d.motionAmount = motion;
        applyModelPositions(pos, motion);
      },
      onComplete: () => {
        d.position = targetPos;
        d.motionAmount = 0;
        applyModelPositions(targetPos, 0);
      },
    });

    return () => tween.kill();
  }, [activeIndex, applyModelPositions, reducedMotion]);

  // Re-lay out models on resize
  useLayoutEffect(() => {
    applyModelPositions(dragRef.current.position, 0);
  }, [viewportWidth, applyModelPositions]);

  // Cross-fade right product panel when centre model changes
  useLayoutEffect(() => {
    if (!panelRef.current) return;
    if (reducedMotion) {
      gsap.fromTo(panelRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return;
    }
    gsap.fromTo(
      panelRef.current,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out', clearProps: 'y' }
    );
  }, [activeIndex, reducedMotion]);

  const resetModelToFront = useCallback(
    (kitIndex, animate = true) => {
      const kit = LOOK_KITS[kitIndex];
      if (!kit) return;
      turnRef.current.rotationY = 0;
      setBackViewByKit((prev) => ({ ...prev, [kit.id]: false }));
      const cardEl = modelCard3dRefs.current[kitIndex];
      if (cardEl && !reducedMotion) {
        if (animate) {
          gsap.to(cardEl, {
            rotationY: 0,
            duration: 0.45,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        } else {
          gsap.set(cardEl, { rotationY: 0 });
        }
      }
    },
    [reducedMotion]
  );

  // Move by signed delta steps on the endless ring (e.g. -1, +1)
  const stepCarousel = useCallback(
    (deltaSteps) => {
      if (kitAdding || deltaSteps === 0) return;
      // Reset current model to front view when changing model
      resetModelToFront(activeIndex, false);
      const nextTarget = Math.round(dragRef.current.targetPosition) + deltaSteps;
      dragRef.current.targetPosition = nextTarget;
      setActiveIndex(wrapIndex(nextTarget, KIT_COUNT));
    },
    [activeIndex, kitAdding, resetModelToFront]
  );

  // Carousel pointer drag handlers (dragging outside centre model changes model)
  const handleCarouselPointerDown = (event) => {
    if (kitAdding || turnRef.current.dragging) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const d = dragRef.current;
    d.dragging = true;
    d.pointerId = event.pointerId;
    d.startX = event.clientX;
    d.startPos = d.position;
    d.lastX = event.clientX;
    d.lastTime = performance.now();
    d.velocity = 0;
    d.moved = false;
  };

  const handleCarouselPointerMove = (event) => {
    const d = dragRef.current;
    if (!d.dragging || d.pointerId !== event.pointerId) return;

    const dx = event.clientX - d.startX;
    if (!d.moved && Math.abs(dx) >= DRAG_THRESHOLD) {
      d.moved = true;
      setIsDragging(true);
      try {
        carouselRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    }

    if (!d.moved) return;

    const spacing = getSpacing();
    const now = performance.now();
    const dt = Math.max(8, now - d.lastTime);
    const instVel = -(event.clientX - d.lastX) / spacing / (dt / 1000);
    d.velocity = d.velocity * 0.55 + instVel * 0.45;
    d.lastX = event.clientX;
    d.lastTime = now;

    const nextPos = d.startPos - dx / spacing;
    d.position = nextPos;
    d.motionAmount = 1;
    applyModelPositions(nextPos, 1);
  };

  const handleCarouselPointerUp = (event) => {
    const d = dragRef.current;
    if (!d.dragging || d.pointerId !== event.pointerId) return;

    d.dragging = false;
    d.pointerId = null;
    setIsDragging(false);

    try {
      carouselRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }

    if (!d.moved) return;

    const momentum = reducedMotion ? 0 : clamp(d.velocity * 0.22, -1.4, 1.4);
    const snappedFloat = Math.round(d.position + momentum);
    const nextIndex = wrapIndex(snappedFloat, KIT_COUNT);
    d.targetPosition = snappedFloat;
    d.velocity = 0;

    if (nextIndex !== activeIndex) {
      resetModelToFront(activeIndex, false);
      setActiveIndex(nextIndex);
    } else {
      const startPos = d.position;
      const proxy = { t: 0 };
      gsap.to(proxy, {
        t: 1,
        duration: reducedMotion ? 0.05 : 0.48,
        ease: 'power3.out',
        onUpdate: () => {
          const pos = startPos + (snappedFloat - startPos) * proxy.t;
          const motion = 1 - proxy.t;
          d.position = pos;
          applyModelPositions(pos, motion);
        },
        onComplete: () => {
          d.position = snappedFloat;
          d.motionAmount = 0;
          applyModelPositions(snappedFloat, 0);
        },
      });
    }
  };

  // Centre model sideways turn handlers
  const handleCenterPointerDown = (event) => {
    if (kitAdding) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.stopPropagation();
    const t = turnRef.current;
    t.dragging = true;
    t.pointerId = event.pointerId;
    t.startX = event.clientX;
    t.startRot = t.rotationY;
    t.startIsBack = Boolean(backViewByKit[activeKit.id]);
    setIsTurningCenter(true);

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleCenterPointerMove = (event) => {
    const t = turnRef.current;
    if (!t.dragging || t.pointerId !== event.pointerId) return;

    const dx = event.clientX - t.startX;

    if (reducedMotion) {
      const nextIsBack = Math.abs(dx) > 48 ? !t.startIsBack : t.startIsBack;
      setBackViewByKit((prev) =>
        Boolean(prev[activeKit.id]) === nextIsBack
          ? prev
          : { ...prev, [activeKit.id]: nextIsBack }
      );
      return;
    }

    const nextRot = clamp(t.startRot + dx * 0.65, -20, 200);
    t.rotationY = nextRot;

    const cardEl = modelCard3dRefs.current[activeIndex];
    if (cardEl) {
      gsap.set(cardEl, { rotationY: nextRot });
    }

    const showingBackNow = nextRot >= 90;
    setBackViewByKit((prev) =>
      Boolean(prev[activeKit.id]) === showingBackNow
        ? prev
        : { ...prev, [activeKit.id]: showingBackNow }
    );
  };

  const handleCenterPointerUp = (event) => {
    const t = turnRef.current;
    if (!t.dragging || t.pointerId !== event.pointerId) return;

    t.dragging = false;
    t.pointerId = null;
    setIsTurningCenter(false);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }

    if (reducedMotion) return;

    const snapBack = t.rotationY >= 90;
    const snapTarget = snapBack ? 180 : 0;
    t.rotationY = snapTarget;
    setBackViewByKit((prev) => ({ ...prev, [activeKit.id]: snapBack }));

    const cardEl = modelCard3dRefs.current[activeIndex];
    if (cardEl) {
      gsap.to(cardEl, {
        rotationY: snapTarget,
        duration: 0.42,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  };

  const handleCarouselKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepCarousel(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepCarousel(-1);
    }
  };

  // Shared drop-to-tote routine for single piece OR whole kit
  const runToteDrop = useCallback(
    (garmentsToDrop, { flipModelToBack = false } = {}) => {
      if (garmentsToDrop.length === 0) return;

      // Measure ONLY the garment layer on the mini-rail BEFORE hiding it; hanger stays
      const measured = garmentsToDrop
        .map((garment) => {
          const slotEl = miniSlotRefs.current[garment.id];
          if (!slotEl) return null;
          const garmentEl =
            slotEl.querySelector('.hung-garment-layer .asset-frame') ||
            slotEl.querySelector('.hung-garment-layer') ||
            slotEl;
          const r = garmentEl.getBoundingClientRect();
          return {
            garment,
            left: r.left,
            top: r.top,
            width: r.width,
            height: r.height || r.width * (4 / 3),
          };
        })
        .filter(Boolean);

      const ids = garmentsToDrop.map((g) => g.id);
      const kitIndexAtStart = activeIndex;

      if (flipModelToBack) {
        setKitAdding(true);
        turnRef.current.rotationY = 180;
        setBackViewByKit((prev) => ({ ...prev, [activeKit.id]: true }));
        const cardEl = modelCard3dRefs.current[kitIndexAtStart];
        if (cardEl && !reducedMotion) {
          gsap.to(cardEl, {
            rotationY: 180,
            duration: 0.45,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      }

      setAddingIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });

      const toteBack = toteBackRef.current;
      const toteFront = toteFrontRef.current;

      const finishAdding = () => {
        onMultipleGarmentsAdded(
          garmentsToDrop.map((g) => ({
            garmentId: g.id,
            size: sizeByGarmentId[g.id] || g.defaultSize,
          }))
        );
        setAddingIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        if (flipModelToBack) {
          setKitAdding(false);
          resetModelToFront(kitIndexAtStart, true);
        }
        setFlyingItems([]);
      };

      if (reducedMotion || !toteBack || !toteFront || measured.length === 0) {
        window.setTimeout(finishAdding, 320);
        return;
      }

      setFlyingItems(measured);

      const toteWidth = toteBack.offsetWidth || 240;
      const toteHeight = toteBack.offsetHeight || 252;
      const toteRestTop = window.innerHeight - toteHeight + 12;
      const toteCenterX = window.innerWidth / 2;

      window.requestAnimationFrame(() => {
        const tl = gsap.timeline();

        // 1. Tote rises smoothly from bottom
        tl.fromTo(
          [toteBack, toteFront],
          { xPercent: -50, x: 0, yPercent: 118, y: 0, opacity: 1 },
          {
            xPercent: -50,
            x: 0,
            yPercent: 4,
            y: 0,
            duration: 0.44,
            ease: 'power3.out',
          },
          0
        );

        // 2. Each garment detaches from mini-rail & arcs into the bag behind its front edge
        measured.forEach((item, idx) => {
          const flyEl = flyingRefs.current[item.garment.id];
          if (!flyEl) return;

          const startX = item.left;
          const startY = item.top;
          const endScale = clamp((toteWidth * 0.56) / item.width, 0.55, 1.05);
          const endCenterX = toteCenterX + (idx - (measured.length - 1) / 2) * 20;
          const endCenterY = toteRestTop + toteHeight * 0.56;
          const endX = endCenterX - item.width / 2;
          const endY = endCenterY - item.height / 2;
          const ctrlX = (startX + item.width / 2 + endCenterX) / 2 - (idx % 2 === 0 ? 40 : -34);
          const ctrlY = Math.min(startY, toteRestTop) - 42;
          const staggerStart = 0.14 + idx * 0.14;

          gsap.set(flyEl, {
            x: startX,
            y: startY,
            width: item.width,
            height: item.height,
            scale: 1,
            rotation: 0,
            opacity: 1,
          });

          const arc = { t: 0 };
          tl.to(
            arc,
            {
              t: 1,
              duration: 0.68,
              ease: 'power2.inOut',
              onUpdate: () => {
                const t = arc.t;
                const inv = 1 - t;
                const bx = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
                const by = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
                const tilt = (idx % 2 === 0 ? -15 : 15) * Math.sin(t * Math.PI);
                const sc = 1 + (endScale - 1) * t;
                flyEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
              },
            },
            staggerStart
          );
        });

        const lastLanding = 0.14 + (measured.length - 1) * 0.14 + 0.66;

        // 3. Soft catch bounce
        tl.to(
          [toteBack, toteFront],
          {
            xPercent: -50,
            x: 0,
            yPercent: 9,
            duration: 0.14,
            ease: 'power2.out',
            yoyo: true,
            repeat: 1,
          },
          lastLanding
        );

        // 4. Commit count + mark empty hangers
        tl.call(
          () => {
            onMultipleGarmentsAdded(
              garmentsToDrop.map((g) => ({
                garmentId: g.id,
                size: sizeByGarmentId[g.id] || g.defaultSize,
              }))
            );
          },
          null,
          lastLanding + 0.08
        );

        // 5. Drop tote out of view
        tl.to(
          [toteBack, toteFront],
          {
            xPercent: -50,
            x: 0,
            yPercent: 118,
            duration: 0.46,
            ease: 'power3.in',
          },
          lastLanding + 0.3
        );

        measured.forEach((item) => {
          const flyEl = flyingRefs.current[item.garment.id];
          if (!flyEl) return;
          tl.to(
            flyEl,
            {
              y: `+=${toteHeight * 1.1}`,
              opacity: 0,
              duration: 0.46,
              ease: 'power3.in',
            },
            lastLanding + 0.3
          );
        });

        tl.call(() => {
          setAddingIds((prev) => {
            const next = new Set(prev);
            ids.forEach((id) => next.delete(id));
            return next;
          });
          if (flipModelToBack) {
            setKitAdding(false);
            resetModelToFront(kitIndexAtStart, true);
          }
          setFlyingItems([]);
        });
      });
    },
    [activeIndex, activeKit.id, onMultipleGarmentsAdded, reducedMotion, resetModelToFront, sizeByGarmentId]
  );

  const handleAddSingle = (garment) => {
    if (addedIds.has(garment.id) || addingIds.has(garment.id) || kitAdding) return;
    runToteDrop([garment], { flipModelToBack: false });
  };

  const handleAddWholeKit = () => {
    if (allKitAdded || anyKitAdding) return;
    const remaining = kitGarments.filter((g) => !addedIds.has(g.id));
    if (remaining.length === 0) return;
    runToteDrop(remaining, { flipModelToBack: true });
  };

  const kitButtonLabel = kitAdding
    ? 'Adding'
    : allKitAdded
      ? 'Added'
      : 'Add the whole kit';

  return (
    <section
      id="shop-the-look"
      className="look-section"
      aria-labelledby="look-section-heading"
    >
      <div className="look-layout">
        {/* Left: Endless 4-model carousel on a shared floor line */}
        <div
          ref={carouselRef}
          className={[
            'look-carousel',
            isDragging ? 'is-dragging' : '',
            isTurningCenter ? 'is-turning' : '',
            finePointer ? 'has-custom-cursor' : '',
            reducedMotion ? 'is-reduced-motion' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          tabIndex={0}
          role="region"
          aria-label="Shop the look models carousel. Drag background to switch model, drag centre model sideways to turn, or use arrow keys."
          onPointerDown={handleCarouselPointerDown}
          onPointerMove={handleCarouselPointerMove}
          onPointerUp={handleCarouselPointerUp}
          onPointerCancel={handleCarouselPointerUp}
          onPointerEnter={() => {
            dragRef.current.hoverTarget = 'carousel';
            syncCursor();
          }}
          onPointerLeave={() => {
            dragRef.current.hoverTarget = null;
            syncCursor();
          }}
          onKeyDown={handleCarouselKeyDown}
        >
          <div className="look-carousel-stage">
            {LOOK_KITS.map((kit, index) => {
              const isBack = Boolean(backViewByKit[kit.id]);
              const isCenter = index === activeIndex;
              const selectedTryOnId = tryOnIdByKit[kit.id] || kit.garmentIds[0];
              const [wornFront, wornBack] = getWornImages(selectedTryOnId);
              const frontFile = wornFront && !missingWornFiles.has(wornFront) ? wornFront : kit.frontImage;
              const backFile = wornBack && !missingWornFiles.has(wornBack) ? wornBack : kit.backImage;

              return (
                <div
                  key={kit.id}
                  ref={(el) => {
                    modelItemRefs.current[index] = el;
                  }}
                  className={`look-model-card${isCenter ? ' is-center' : ''}`}
                  onPointerEnter={(event) => {
                    event.stopPropagation();
                    dragRef.current.hoverTarget = isCenter ? 'center' : 'side';
                    syncCursor();
                  }}
                  onPointerLeave={() => {
                    dragRef.current.hoverTarget = 'carousel';
                    syncCursor();
                  }}
                  onPointerDown={isCenter ? handleCenterPointerDown : undefined}
                  onPointerMove={isCenter ? handleCenterPointerMove : undefined}
                  onPointerUp={isCenter ? handleCenterPointerUp : undefined}
                  onPointerCancel={isCenter ? handleCenterPointerUp : undefined}
                  onClick={() => {
                    if (dragRef.current.moved || isCenter) return;
                    let delta = ((index - activeIndex) % KIT_COUNT + KIT_COUNT) % KIT_COUNT;
                    if (delta > KIT_COUNT / 2) delta -= KIT_COUNT;
                    stepCarousel(delta);
                  }}
                >
                  <div className="look-model-floor-shadow" aria-hidden="true" />

                  <div className="look-model-perspective">
                    {reducedMotion ? (
                      <div className="look-model-frame">
                        <div
                          className={`look-model-face${isBack ? ' is-hidden' : ''}`}
                          aria-hidden={isBack}
                        >
                          <CrossFadeModelFace
                            file={frontFile}
                            fallbackFile={kit.frontImage}
                            alt={kit.alt}
                            label={`${kit.label} (Front)`}
                            reducedMotion={reducedMotion}
                          />
                        </div>
                        <div
                          className={`look-model-face look-model-face--back-fade${isBack ? '' : ' is-hidden'}`}
                          aria-hidden={!isBack}
                        >
                          <CrossFadeModelFace
                            file={backFile}
                            fallbackFile={kit.backImage}
                            alt={`${kit.label} model back view`}
                            label={`${kit.label} (Back)`}
                            reducedMotion={reducedMotion}
                          />
                        </div>
                      </div>
                    ) : isCenter ? (
                      <Turntable
                        front={frontFile}
                        back={backFile}
                        isBack={isBack}
                        onFace={(back) =>
                          setBackViewByKit((prev) => ({ ...prev, [kit.id]: back }))
                        }
                        alt={kit.alt}
                      />
                    ) : (
                      <div
                        ref={(el) => {
                          modelCard3dRefs.current[index] = el;
                        }}
                        className="look-model-3d-card"
                      >
                        <div className="look-model-3d-face">
                          <CrossFadeModelFace
                            file={frontFile}
                            fallbackFile={kit.frontImage}
                            alt={kit.alt}
                            label={`${kit.label} (Front)`}
                            reducedMotion={reducedMotion}
                          />
                        </div>
                        <div className="look-model-3d-face look-model-3d-face--back">
                          <CrossFadeModelFace
                            file={backFile}
                            fallbackFile={kit.backImage}
                            alt={`${kit.label} model back view`}
                            label={`${kit.label} (Back)`}
                            reducedMotion={reducedMotion}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Matching pieces, mini-rail & bottom kit bar */}
        <div className="look-panel">
          <div ref={panelRef} className="look-panel-body">
            <div className="look-panel-header">
              <p className="eyebrow muted" id="look-section-heading">
                Shop the look
              </p>
              <p className="eyebrow look-count-line">
                {getPieceHeading(kitGarments.length, activeKit.seenOn)}
              </p>
            </div>

            <hr className="look-rule" />

            <div
              className="look-pieces-grid"
              style={{
                '--kit-cols': kitGarments.length,
              }}
            >
              {kitGarments.map((garment) => {
                const isAdded = addedIds.has(garment.id);
                const isAdding = addingIds.has(garment.id);
                const btnLabel = isAdding ? 'Adding' : isAdded ? 'Added' : 'Add';

                return (
                  <div key={garment.id} className="look-piece-col">
                    <div className="look-piece-info">
                      <h3 className="look-piece-title">{garment.name}</h3>
                      <p className="look-piece-details">{garment.shortDetails}</p>
                      <p className="look-piece-price">{formatPrice(garment.price)}</p>

                      <div
                        className="size-row look-size-row"
                        role="radiogroup"
                        aria-label={`Size for ${garment.name}`}
                      >
                        {garment.sizes.map((size) => {
                          const selected =
                            (sizeByGarmentId[garment.id] || garment.defaultSize) === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              className={`size-box size-box--sm${selected ? ' is-selected' : ''}`}
                              onClick={() =>
                                setSizeByGarmentId((prev) => ({
                                  ...prev,
                                  [garment.id]: size,
                                }))
                              }
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={isAdded || isAdding || kitAdding}
                        className={[
                          'btn-flat btn-primary look-add-btn',
                          isAdding ? 'is-adding' : '',
                          isAdded ? 'is-added' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => handleAddSingle(garment)}
                      >
                        {btnLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Try on: all items for the current model */}
            <div className="look-tryon" aria-label={`Try on pieces for ${activeKit.label}`}>
              <p className="eyebrow muted look-tryon-label">Try on</p>
              <div className="look-tryon-row">
                {tryOnGarments.map((garment) => {
                  const activeTryOnId = tryOnIdByKit[activeKit.id] || activeKit.garmentIds[0];
                  const isActiveLook = activeTryOnId === garment.id;
                  return (
                    <button
                      key={garment.id}
                      type="button"
                      aria-pressed={isActiveLook}
                      className={`look-tryon-chip${isActiveLook ? ' is-selected' : ''}`}
                      onClick={() => {
                        setTryOnIdByKit((prev) => ({
                          ...prev,
                          [activeKit.id]: garment.id,
                        }));
                        if (backViewByKit[activeKit.id]) {
                          resetModelToFront(activeIndex, true);
                        }
                      }}
                    >
                      <span className="look-tryon-thumb" aria-hidden="true">
                        <img
                          src={`/images/${garment.frontImage}`}
                          alt=""
                          loading="eager"
                        />
                      </span>
                      <span className="look-tryon-name">{garment.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Small rail below piece columns */}
            <div className="look-mini-rail">
              <div className="look-mini-rail-bar" aria-hidden="true" />
              <div
                className="look-mini-rail-grid"
                style={{ '--kit-cols': kitGarments.length }}
              >
                {kitGarments.map((garment) => {
                  const isAdded = addedIds.has(garment.id);
                  const isFlying = addingIds.has(garment.id);
                  const hideGarment = isAdded || isFlying;
                  const isClip = garment.hangerImage === SHARED_ASSETS.hangerClip.file;
                  const hangerAlt = isClip
                    ? SHARED_ASSETS.hangerClip.alt
                    : SHARED_ASSETS.hanger.alt;
                  const offset = garment.hangerOffset || { x: 0, y: 15 };

                  return (
                    <div
                      key={garment.id}
                      ref={(el) => {
                        miniSlotRefs.current[garment.id] = el;
                      }}
                      className="look-mini-slot"
                    >
                      <div className="look-mini-garment hung-piece">
                        <div className="hung-hanger-layer" aria-hidden="true">
                          <AssetFrame
                            file={garment.hangerImage}
                            alt={hangerAlt}
                            variant="hanger"
                          />
                        </div>

                        {!hideGarment && (
                          <div
                            className="hung-garment-layer"
                            style={{
                              paddingTop: `${offset.y}%`,
                              marginLeft: `${offset.x}%`,
                            }}
                          >
                            <AssetFrame
                              file={garment.frontImage}
                              alt={`${garment.name} front view`}
                              variant="garment"
                              label={garment.name}
                              swatchHint={garment.swatchHint}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={allKitAdded || anyKitAdding}
            className={[
              'btn-flat btn-primary look-kit-bar',
              kitAdding ? 'is-adding' : '',
              allKitAdded ? 'is-added' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={handleAddWholeKit}
          >
            <span>{kitButtonLabel}</span>
            <span className="look-kit-prices">
              <span className="look-kit-old-price">{formatPrice(originalTotal)}</span>
              <span>{formatPrice(kitPrice)}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Synchronized tote layers for Shop the Look drops */}
      <div ref={toteBackRef} className="tote-stage" aria-hidden="true">
        <div className="tote-back-rim">
          <ToteBackLayer status={toteStatus} />
        </div>
      </div>

      {flyingItems.map((item) => (
        <div
          key={item.garment.id}
          ref={(el) => {
            flyingRefs.current[item.garment.id] = el;
          }}
          className="flying-garment"
          style={{ width: item.width, height: item.height }}
          aria-hidden="true"
        >
          <AssetFrame
            file={item.garment.frontImage}
            alt=""
            variant="garment"
            label={item.garment.name}
            swatchHint={item.garment.swatchHint}
          />
        </div>
      ))}

      <div ref={toteFrontRef} className="tote-front-layer" aria-hidden="true">
        <ToteFrontLayer status={toteStatus} />
      </div>
    </section>
  );
}
