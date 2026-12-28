import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { SITE_CONFIG, formatPrice } from '../config.js';
import { GARMENTS, SHARED_ASSETS } from '../data/catalog.js';
import AssetFrame from './AssetFrame.jsx';
import WornPreview from './WornPreview.jsx';
import { ToteBackLayer, ToteFrontLayer, useToteAssetStatus } from './ToteVisual.jsx';

const DRAG_THRESHOLD = 7;
const MAX_SWING_DEG = 10;

function computeLayoutMetrics(viewportWidth) {
  if (viewportWidth < 600) {
    const garmentWidth = Math.max(138, Math.min(168, Math.round(viewportWidth * 0.4)));
    return {
      garmentWidth,
      gap: 20,
      pad: Math.max(20, Math.round(viewportWidth * 0.06)),
      isMobile: true,
    };
  }
  if (viewportWidth < 960) {
    const garmentWidth = Math.max(162, Math.min(190, Math.round(viewportWidth * 0.23)));
    return {
      garmentWidth,
      gap: 30,
      pad: Math.max(28, Math.round(viewportWidth * 0.05)),
      isMobile: viewportWidth < 768,
    };
  }
  const garmentWidth = Math.max(196, Math.min(234, Math.round(viewportWidth * 0.162)));
  return {
    garmentWidth,
    gap: Math.max(34, Math.min(48, Math.round(viewportWidth * 0.032))),
    pad: Math.max(48, Math.round(viewportWidth * 0.055)),
    isMobile: false,
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export default function ClothesRail({
  reducedMotion,
  addedIds,
  onGarmentAdded,
  onCursorChange,
  sectionRef,
}) {
  const stageRef = useRef(null);
  const railBarRef = useRef(null);
  const trackRef = useRef(null);
  const slotRefs = useRef([]);
  const slotInnerRefs = useRef([]);
  const headingRef = useRef(null);
  const sublineRef = useRef(null);
  const panelRef = useRef(null);
  const liftedLayerRef = useRef(null);
  const liftedGarmentRef = useRef(null);
  const liftedCardRef = useRef(null);
  const liftedShadowRef = useRef(null);
  const toteBackRef = useRef(null);
  const toteFrontRef = useRef(null);
  const flyingRef = useRef(null);
  const addButtonRef = useRef(null);

  const toteStatus = useToteAssetStatus();

  const [metrics, setMetrics] = useState(() =>
    computeLayoutMetrics(typeof window !== 'undefined' ? window.innerWidth : 1440)
  );
  const [selectedId, setSelectedId] = useState(null);
  const [selectedSizeById, setSelectedSizeById] = useState(() =>
    Object.fromEntries(GARMENTS.map((g) => [g.id, g.defaultSize]))
  );
  const [isBackView, setIsBackView] = useState(false);
  const [addPhase, setAddPhase] = useState('idle'); // 'idle' | 'adding' | 'added'
  const [isRailDragging, setIsRailDragging] = useState(false);
  const [isTurning, setIsTurning] = useState(false);
  const [railEdgeState, setRailEdgeState] = useState({ atStart: true, atEnd: false });
  const [finePointer, setFinePointer] = useState(false);
  const [flyingGarment, setFlyingGarment] = useState(null);

  const selectedGarment = useMemo(
    () => GARMENTS.find((g) => g.id === selectedId) || null,
    [selectedId]
  );

  // Physics state stored in refs for 60fps transform-only updates
  const physRef = useRef({
    x: 0,
    vx: 0,
    minX: 0,
    maxX: 0,
    dragging: false,
    pointerId: null,
    startX: 0,
    startRailX: 0,
    lastX: 0,
    lastTime: 0,
    moved: false,
    rafId: null,
    lastTick: 0,
    angles: GARMENTS.map(() => 0),
    angVels: GARMENTS.map(() => 0),
    stiffnesses: GARMENTS.map((_, i) => 56 + ((i * 7) % 19)),
    dampings: GARMENTS.map((_, i) => 6.4 + ((i * 3) % 5) * 0.42),
    hoveredIndex: null,
    hoveringStage: false,
    hoveringLifted: false,
  });

  // Inspection / turn / transition state stored in refs
  const inspectRef = useRef({
    activeId: null,
    originRect: null,
    targetRect: null,
    rotationY: 0,
    turnDragging: false,
    turnPointerId: null,
    turnStartX: 0,
    turnStartRot: 0,
    turnStartIsBack: false,
    animating: false,
    hasRunLoad: false,
  });

  // Detect fine pointer (custom cursor off on touch screens)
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

  const updateEdgeState = useCallback(() => {
    const p = physRef.current;
    const atStart = p.x >= p.maxX - 2;
    const atEnd = p.x <= p.minX + 2;
    setRailEdgeState((prev) =>
      prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd }
    );
  }, []);

  const computeBounds = useCallback(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;
    const vw = stage.clientWidth;
    const tw = track.scrollWidth;
    const p = physRef.current;

    if (tw <= vw) {
      const centered = Math.round((vw - tw) / 2);
      p.minX = centered;
      p.maxX = centered;
      p.x = centered;
      gsap.set(track, { x: centered });
    } else {
      p.maxX = 0;
      p.minX = vw - tw;
      p.x = clamp(p.x, p.minX, p.maxX);
      gsap.set(track, { x: p.x });
    }
    updateEdgeState();
  }, [updateEdgeState]);

  const applyPendulumTransforms = useCallback(() => {
    const p = physRef.current;
    for (let i = 0; i < GARMENTS.length; i += 1) {
      const inner = slotInnerRefs.current[i];
      if (inner) {
        inner.style.transform = `rotate(${p.angles[i].toFixed(3)}deg)`;
      }
    }
  }, []);

  const tickPhysics = useCallback(
    (now) => {
      const p = physRef.current;
      const dtRaw = p.lastTick ? (now - p.lastTick) / 1000 : 1 / 60;
      p.lastTick = now;
      const dt = Math.min(dtRaw, 0.032);

      const prevVx = p.vx;
      let activeMotion = false;

      if (!p.dragging) {
        // Momentum & rubber-band return
        const overscrollHigh = p.x > p.maxX ? p.x - p.maxX : 0;
        const overscrollLow = p.x < p.minX ? p.x - p.minX : 0;

        if (overscrollHigh !== 0 || overscrollLow !== 0) {
          const target = overscrollHigh !== 0 ? p.maxX : p.minX;
          const force = (target - p.x) * 140;
          p.vx += force * dt;
          p.vx *= Math.pow(0.06, dt);
        } else {
          p.vx *= Math.pow(0.045, dt);
        }

        p.x += p.vx * dt;

        if (
          Math.abs(p.vx) < 0.8 &&
          Math.abs(p.x - clamp(p.x, p.minX, p.maxX)) < 0.6
        ) {
          p.x = clamp(p.x, p.minX, p.maxX);
          p.vx = 0;
        } else {
          activeMotion = true;
        }

        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, 0, 0)`;
        }
        updateEdgeState();
      } else {
        activeMotion = true;
      }

      // Apply pendulum torque against direction of travel
      const accel = (p.vx - prevVx) / Math.max(dt, 0.008);
      const velDrive = p.vx;

      for (let i = 0; i < GARMENTS.length; i += 1) {
        if (reducedMotion) {
          p.angles[i] = 0;
          p.angVels[i] = 0;
          continue;
        }

        // Slight neighbour variation for realistic staggered swing
        const phaseScale = 0.88 + ((i * 11) % 7) * 0.04;
        const targetAngle = clamp(
          (-velDrive * 0.0092 - accel * 0.00055) * phaseScale,
          -MAX_SWING_DEG,
          MAX_SWING_DEG
        );

        const k = p.stiffnesses[i];
        const c = p.dampings[i];
        const springForce = (targetAngle - p.angles[i]) * k;
        p.angVels[i] += (springForce - p.angVels[i] * c) * dt;
        p.angles[i] = clamp(p.angles[i] + p.angVels[i] * dt, -MAX_SWING_DEG * 1.12, MAX_SWING_DEG * 1.12);

        if (Math.abs(p.angles[i]) > 0.03 || Math.abs(p.angVels[i]) > 0.05) {
          activeMotion = true;
        } else {
          p.angles[i] = 0;
          p.angVels[i] = 0;
        }
      }

      applyPendulumTransforms();

      if (activeMotion) {
        p.rafId = window.requestAnimationFrame(tickPhysics);
      } else {
        p.rafId = null;
        p.lastTick = 0;
      }
    },
    [applyPendulumTransforms, reducedMotion, updateEdgeState]
  );

  const ensurePhysicsLoop = useCallback(() => {
    const p = physRef.current;
    if (p.rafId == null) {
      p.lastTick = 0;
      p.rafId = window.requestAnimationFrame(tickPhysics);
    }
  }, [tickPhysics]);

  const impulseRail = useCallback(
    (deltaX) => {
      if (inspectRef.current.activeId) return;
      const p = physRef.current;
      const target = clamp(p.x + deltaX, p.minX, p.maxX);
      const diff = target - p.x;
      if (Math.abs(diff) < 1) return;

      if (reducedMotion) {
        p.x = target;
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${p.x}px, 0, 0)`;
        }
        updateEdgeState();
        return;
      }

      p.vx = diff * 3.85;
      ensurePhysicsLoop();
    },
    [ensurePhysicsLoop, reducedMotion, updateEdgeState]
  );

  // Sync responsive layout metrics
  useEffect(() => {
    const onResize = () => {
      setMetrics(computeLayoutMetrics(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useLayoutEffect(() => {
    computeBounds();
  }, [metrics, computeBounds]);

  // Page load entrance animation
  useLayoutEffect(() => {
    const slots = slotRefs.current.filter(Boolean);
    const inners = slotInnerRefs.current.filter(Boolean);
    const heading = headingRef.current;
    const subline = sublineRef.current;

    if (reducedMotion) {
      gsap.set(slots, { x: 0, opacity: 1 });
      gsap.set([heading, subline].filter(Boolean), { y: 0, opacity: 1 });
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    gsap.set(slots, { x: 160, opacity: 0 });
    gsap.set(inners, { rotation: -7 });
    gsap.set([heading, subline].filter(Boolean), { y: 18, opacity: 0 });

    tl.to(slots, {
      x: 0,
      opacity: 1,
      duration: 0.65,
      stagger: 0.055,
      clearProps: 'x',
    })
      .to(
        inners,
        {
          rotation: 0,
          duration: 0.9,
          stagger: 0.055,
          ease: 'elastic.out(1, 0.55)',
          onComplete: () => {
            physRef.current.angles.fill(0);
            physRef.current.angVels.fill(0);
          },
        },
        0.08
      )
      .to(
        [heading, subline].filter(Boolean),
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
        },
        0.35
      );

    return () => tl.kill();
  }, [reducedMotion]);

  // Cleanup rAF on unmount
  useEffect(() => {
    return () => {
      if (physRef.current.rafId != null) {
        window.cancelAnimationFrame(physRef.current.rafId);
      }
      onCursorChange(null);
    };
  }, [onCursorChange]);

  const computeCursorLabel = useCallback(() => {
    const p = physRef.current;
    if (!finePointer) return null;
    if (inspectRef.current.activeId) {
      return p.hoveringLifted ? 'TURN' : null;
    }
    if (p.dragging) return 'DRAG';
    if (p.hoveredIndex != null && !addedIds.has(GARMENTS[p.hoveredIndex]?.id)) {
      return 'VIEW';
    }
    if (p.hoveringStage) return 'DRAG';
    return null;
  }, [addedIds, finePointer]);

  const syncCursor = useCallback(() => {
    onCursorChange(computeCursorLabel());
  }, [computeCursorLabel, onCursorChange]);

  useEffect(() => {
    syncCursor();
  }, [selectedId, addedIds, syncCursor]);

  const getLiftedTargetRect = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return null;
    const sr = stage.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;

    if (isMobile) {
      const targetWidth = Math.min(280, Math.round(sr.width * 0.66));
      const targetHeight = Math.round(targetWidth * (4 / 3));
      const left = Math.round((sr.width - targetWidth) / 2);
      const top = 64;
      return { left, top, width: targetWidth, height: targetHeight };
    }

    const baseWidth = metrics.garmentWidth;
    const maxHeight = Math.max(360, Math.min(540, sr.height - 96));
    const maxWidthFromHeight = Math.round(maxHeight * (3 / 4));
    const targetWidth = Math.min(Math.round(baseWidth * 1.95), maxWidthFromHeight, 390);
    const targetHeight = Math.round(targetWidth * (4 / 3));
    const left = Math.round(clamp(sr.width * 0.255 - targetWidth / 2, 24, sr.width * 0.44 - targetWidth / 2));
    const top = Math.round(clamp((sr.height - targetHeight) * 0.46 + 18, 66, sr.height - targetHeight - 16));
    return { left, top, width: targetWidth, height: targetHeight };
  }, [metrics.garmentWidth]);

  // Open / Lift garment off the rail
  const openGarment = useCallback(
    (index) => {
      const garment = GARMENTS[index];
      if (!garment || addedIds.has(garment.id) || inspectRef.current.activeId || inspectRef.current.animating) {
        return;
      }

      const stage = stageRef.current;
      const slotEl = slotRefs.current[index];
      if (!stage || !slotEl) return;

      const stageRect = stage.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const originRect = {
        left: slotRect.left - stageRect.left,
        top: slotRect.top - stageRect.top,
        width: slotRect.width,
        height: slotRect.width * (4 / 3),
      };
      const targetRect = getLiftedTargetRect();
      if (!targetRect) return;

      inspectRef.current.activeId = garment.id;
      inspectRef.current.originRect = originRect;
      inspectRef.current.targetRect = targetRect;
      inspectRef.current.rotationY = 0;
      inspectRef.current.animating = true;

      setIsBackView(false);
      setAddPhase('idle');
      setSelectedId(garment.id);
      onCursorChange(null);
      // the banner sits above the rail, so bring the whole rail into view
      stage.closest('section')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });

      // Wait one frame for lifted overlay & panel DOM to mount
      window.requestAnimationFrame(() => {
        const liftedEl = liftedLayerRef.current;
        const cardEl = liftedCardRef.current;
        const shadowEl = liftedShadowRef.current;
        const panelEl = panelRef.current;

        const otherSlots = slotRefs.current.filter((el, i) => el && i !== index);
        const currentSlot = slotRefs.current[index];

        if (currentSlot) {
          gsap.set(currentSlot, { opacity: 0 });
        }

        if (cardEl) {
          gsap.set(cardEl, { rotationY: 0, clearProps: 'opacity' });
        }

        if (reducedMotion) {
          gsap.to(otherSlots, { opacity: 0.15, duration: 0.25, ease: 'power2.out' });
          if (liftedEl) {
            gsap.set(liftedEl, {
              x: targetRect.left,
              y: targetRect.top,
              width: targetRect.width,
              height: targetRect.height,
              scale: 1,
              opacity: 0,
            });
            gsap.to(liftedEl, {
              opacity: 1,
              duration: 0.28,
              onComplete: () => {
                inspectRef.current.animating = false;
              },
            });
          } else {
            inspectRef.current.animating = false;
          }
          if (panelEl) {
            gsap.fromTo(panelEl, { opacity: 0 }, { opacity: 1, duration: 0.28 });
          }
          return;
        }

        // Fade other garments on rail to 15%
        gsap.to(otherSlots, {
          opacity: 0.15,
          duration: 0.5,
          ease: 'power2.out',
          overwrite: 'auto',
        });

        // Lift selected garment from exact rail position to left-centre at ~2x size
        if (liftedEl) {
          const originCenterX = originRect.left + originRect.width / 2;
          const originCenterY = originRect.top + originRect.height / 2;
          const targetCenterX = targetRect.left + targetRect.width / 2;
          const targetCenterY = targetRect.top + targetRect.height / 2;
          const startScale = originRect.width / targetRect.width;

          gsap.set(liftedEl, {
            width: targetRect.width,
            height: targetRect.height,
            x: originCenterX - targetRect.width / 2,
            y: originCenterY - targetRect.height / 2,
            scale: startScale,
            opacity: 1,
            transformOrigin: '50% 50%',
          });

          if (shadowEl) {
            gsap.fromTo(
              shadowEl,
              { filter: 'drop-shadow(0 0px 0px rgba(20, 23, 28, 0))' },
              {
                filter: 'drop-shadow(0 20px 28px rgba(20, 23, 28, 0.15))',
                duration: 0.6,
                ease: 'power3.out',
              }
            );
          }

          gsap.to(liftedEl, {
            x: targetCenterX - targetRect.width / 2,
            y: targetCenterY - targetRect.height / 2,
            scale: 1,
            duration: 0.62,
            ease: 'power3.out',
            onComplete: () => {
              inspectRef.current.animating = false;
            },
          });
        } else {
          inspectRef.current.animating = false;
        }

        if (panelEl) {
          gsap.fromTo(
            panelEl,
            { opacity: 0, x: 26 },
            {
              opacity: 1,
              x: 0,
              duration: 0.54,
              delay: 0.12,
              ease: 'power3.out',
              clearProps: 'x',
            }
          );
        }
      });
    },
    [addedIds, getLiftedTargetRect, onCursorChange, reducedMotion]
  );

  // Close / Hang garment back on the rail
  const closeGarment = useCallback(() => {
    const activeId = inspectRef.current.activeId;
    if (!activeId || inspectRef.current.animating || addPhase === 'adding') return;

    const index = GARMENTS.findIndex((g) => g.id === activeId);
    const wasAdded = addedIds.has(activeId);
    const liftedEl = liftedLayerRef.current;
    const panelEl = panelRef.current;
    const shadowEl = liftedShadowRef.current;
    const slotEl = slotRefs.current[index];
    const stage = stageRef.current;

    inspectRef.current.animating = true;
    physRef.current.hoveringLifted = false;
    onCursorChange(null);

    const allSlots = slotRefs.current.filter(Boolean);

    const finishClose = () => {
      inspectRef.current.activeId = null;
      inspectRef.current.originRect = null;
      inspectRef.current.targetRect = null;
      inspectRef.current.rotationY = 0;
      inspectRef.current.animating = false;
      setSelectedId(null);
      setIsBackView(false);
      setAddPhase('idle');
      gsap.set(allSlots, { clearProps: 'opacity' });
    };

    if (panelEl) {
      gsap.to(panelEl, {
        opacity: 0,
        x: reducedMotion ? 0 : 18,
        duration: reducedMotion ? 0.18 : 0.28,
        ease: 'power2.in',
      });
    }

    gsap.to(
      allSlots.filter((_, i) => i !== index || wasAdded),
      {
        opacity: 1,
        duration: reducedMotion ? 0.22 : 0.45,
        ease: 'power2.out',
      }
    );

    if (wasAdded || !liftedEl || !slotEl || !stage || reducedMotion) {
      if (liftedEl && !wasAdded) {
        gsap.to(liftedEl, {
          opacity: 0,
          duration: 0.22,
          onComplete: () => {
            if (slotEl) gsap.set(slotEl, { opacity: 1 });
            finishClose();
          },
        });
      } else {
        window.setTimeout(finishClose, 220);
      }
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const slotRect = slotEl.getBoundingClientRect();
    const destCenterX = slotRect.left - stageRect.left + slotRect.width / 2;
    const destCenterY = slotRect.top - stageRect.top + (slotRect.width * (4 / 3)) / 2;
    const targetRect = inspectRef.current.targetRect;
    const destScale = slotRect.width / targetRect.width;

    // First snap back to front view subtly if rotated
    if (liftedCardRef.current && Math.abs(inspectRef.current.rotationY) > 1) {
      gsap.to(liftedCardRef.current, { rotationY: 0, duration: 0.25, ease: 'power2.out' });
    }

    if (shadowEl) {
      gsap.to(shadowEl, {
        filter: 'drop-shadow(0 0px 0px rgba(20, 23, 28, 0))',
        duration: 0.48,
        ease: 'power2.out',
      });
    }

    gsap.to(liftedEl, {
      x: destCenterX - targetRect.width / 2,
      y: destCenterY - targetRect.height / 2,
      scale: destScale,
      duration: 0.52,
      ease: 'power3.out',
      onComplete: () => {
        if (slotEl) gsap.set(slotEl, { opacity: 1 });
        // Give the returning garment a soft pendulum sway on landing
        if (index >= 0) {
          physRef.current.angVels[index] += 26;
          ensurePhysicsLoop();
        }
        finishClose();
      },
    });
  }, [addPhase, addedIds, ensurePhysicsLoop, onCursorChange, reducedMotion]);

  // Esc key closes inspection
  useEffect(() => {
    if (!selectedId) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeGarment();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, closeGarment]);

  // Toggle Front / Back flip
  const handleToggleFlip = useCallback(() => {
    if (!selectedId || addPhase === 'adding' || addPhase === 'added') return;
    const nextIsBack = !isBackView;
    const nextRot = nextIsBack ? 180 : 0;
    inspectRef.current.rotationY = nextRot;
    setIsBackView(nextIsBack);

    if (!reducedMotion && liftedCardRef.current) {
      gsap.to(liftedCardRef.current, {
        rotationY: nextRot,
        duration: 0.58,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  }, [addPhase, isBackView, reducedMotion, selectedId]);

  // Add to tote animation (curved path behind front edge of rising tote bag; only garment moves)
  const handleAddToTote = useCallback(() => {
    if (!selectedGarment || addPhase !== 'idle') return;

    const index = GARMENTS.findIndex((g) => g.id === selectedGarment.id);
    const slotEl = slotRefs.current[index];
    const liftedEl = liftedLayerRef.current;
    const garmentEl = liftedGarmentRef.current;
    const toteBack = toteBackRef.current;
    const toteFront = toteFrontRef.current;
    const isMobile = window.innerWidth < 768;

    setAddPhase('adding');

    if (reducedMotion || !garmentEl || !liftedEl || !toteBack || !toteFront) {
      gsap.to(garmentEl || liftedEl, {
        opacity: 0,
        duration: 0.3,
        onComplete: () => {
          onGarmentAdded(selectedGarment.id, selectedSizeById[selectedGarment.id]);
          setAddPhase('added');
          if (slotEl) gsap.set(slotEl, { opacity: 1 });
        },
      });
      return;
    }

    const garmentImgEl = garmentEl.querySelector('.asset-frame') || garmentEl;
    const garmentRect = garmentImgEl.getBoundingClientRect();
    const toteWidth = toteBack.offsetWidth || 240;
    const toteHeight = toteBack.offsetHeight || 252;
    const toteRestTop = window.innerHeight - toteHeight + 12;
    const toteCenterX = window.innerWidth / 2;

    setFlyingGarment({
      garment: selectedGarment,
      back: isBackView,
      width: garmentRect.width,
      height: garmentRect.height,
    });

    // Wait a frame so flying element renders at exact garment coordinates while hanger stays
    window.requestAnimationFrame(() => {
      const flyEl = flyingRef.current;
      if (!flyEl) {
        onGarmentAdded(selectedGarment.id, selectedSizeById[selectedGarment.id]);
        setAddPhase('added');
        return;
      }

      // Hide only the garment layer; the hanger stays in place
      gsap.set(garmentEl, { opacity: 0, pointerEvents: 'none' });

      const startX = garmentRect.left;
      const startY = garmentRect.top;
      gsap.set(flyEl, {
        x: startX,
        y: startY,
        scale: 1,
        rotation: 0,
        opacity: 1,
        transformOrigin: '50% 50%',
      });

      const endScale = clamp((toteWidth * 0.62) / garmentRect.width, 0.34, 0.56);
      const endCenterX = toteCenterX;
      // Drop into top opening right behind front lip (34% down from tote top)
      const endCenterY = toteRestTop + toteHeight * 0.56;
      const endX = endCenterX - garmentRect.width / 2;
      const endY = endCenterY - garmentRect.height / 2;

      const startCenterX = startX + garmentRect.width / 2;
      const ctrlX = (startCenterX + endCenterX) / 2 - (isMobile ? 28 : 48);
      const ctrlY = Math.min(startY, toteRestTop) - 36;

      const arc = { t: 0 };
      const tl = gsap.timeline();

      // 1. Tote rises from bottom
      tl.fromTo(
        [toteBack, toteFront],
        { xPercent: -50, x: 0, yPercent: 118, y: 0, opacity: 1 },
        {
          xPercent: -50,
          x: 0,
          yPercent: 4,
          y: 0,
          duration: 0.46,
          ease: 'power3.out',
        },
        0
      );

      // 2. Garment detaches, tilts, shrinks and arcs down behind front edge of tote
      tl.to(
        arc,
        {
          t: 1,
          duration: 0.72,
          ease: 'power2.inOut',
          onUpdate: () => {
            const t = arc.t;
            const inv = 1 - t;
            const bx = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
            const by = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
            const rot = t < 0.45 ? -16 * (t / 0.45) : -16 + 19 * ((t - 0.45) / 0.55);
            const sc = 1 + (endScale - 1) * t;
            flyEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
          },
        },
        0.16
      );

      // 3. Soft catch bounce when garment lands inside bag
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
        0.84
      );

      // 4. Mark added + bump tote count badge
      tl.call(
        () => {
          onGarmentAdded(selectedGarment.id, selectedSizeById[selectedGarment.id]);
          setAddPhase('added');
          if (slotEl) gsap.set(slotEl, { opacity: 1 });
        },
        null,
        0.92
      );

      // 5. Drop tote bag back out of view with the garment inside
      tl.to(
        [toteBack, toteFront],
        {
          xPercent: -50,
          x: 0,
          yPercent: 118,
          duration: 0.48,
          ease: 'power3.in',
        },
        1.16
      );

      tl.to(
        flyEl,
        {
          y: `+=${toteHeight * 1.12}`,
          opacity: 0,
          duration: 0.48,
          ease: 'power3.in',
        },
        1.16
      );

      tl.call(() => {
        setFlyingGarment(null);
      });
    });
  }, [addPhase, isBackView, onGarmentAdded, reducedMotion, selectedGarment, selectedSizeById]);

  // Rail pointer drag handlers
  const handleStagePointerDown = (event) => {
    if (inspectRef.current.activeId) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const p = physRef.current;
    p.dragging = true;
    p.pointerId = event.pointerId;
    p.startX = event.clientX;
    p.startRailX = p.x;
    p.lastX = event.clientX;
    p.lastTime = performance.now();
    p.moved = false;
    p.vx = 0;

    setIsRailDragging(false);
    ensurePhysicsLoop();
  };

  const handleStagePointerMove = (event) => {
    const p = physRef.current;
    if (inspectRef.current.activeId) return;

    if (!p.dragging || p.pointerId !== event.pointerId) return;

    const dxTotal = event.clientX - p.startX;
    if (!p.moved && Math.abs(dxTotal) >= DRAG_THRESHOLD) {
      p.moved = true;
      setIsRailDragging(true);
      try {
        stageRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      syncCursor();
    }

    if (!p.moved) return;

    const now = performance.now();
    const dt = Math.max((now - p.lastTime) / 1000, 0.008);
    const instantVx = (event.clientX - p.lastX) / dt;
    p.vx = p.vx * 0.5 + instantVx * 0.5;
    p.lastX = event.clientX;
    p.lastTime = now;

    let nextX = p.startRailX + dxTotal;
    // Rubber-band resistance at rail ends
    if (nextX > p.maxX) {
      nextX = p.maxX + (nextX - p.maxX) * 0.28;
    } else if (nextX < p.minX) {
      nextX = p.minX + (nextX - p.minX) * 0.28;
    }
    p.x = nextX;

    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, 0, 0)`;
    }
    updateEdgeState();
    ensurePhysicsLoop();
  };

  const handleStagePointerUp = (event) => {
    const p = physRef.current;
    if (!p.dragging || p.pointerId !== event.pointerId) return;

    p.dragging = false;
    p.pointerId = null;
    setIsRailDragging(false);
    try {
      stageRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }

    if (p.moved) {
      p.vx = clamp(p.vx, -2400, 2400);
      ensurePhysicsLoop();
    }
    syncCursor();
  };

  const handleStageWheel = (event) => {
    if (inspectRef.current.activeId) return;
    const dominantX = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!dominantX && !event.shiftKey) return;
    const delta = dominantX ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 1) return;

    event.preventDefault();
    const p = physRef.current;
    p.x = clamp(p.x - delta * 1.15, p.minX - 60, p.maxX + 60);
    p.vx = clamp(-delta * 7, -1400, 1400);
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, 0, 0)`;
    }
    updateEdgeState();
    ensurePhysicsLoop();
  };

  const handleStageKeyDown = (event) => {
    if (inspectRef.current.activeId) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      impulseRail(-(metrics.garmentWidth + metrics.gap));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      impulseRail(metrics.garmentWidth + metrics.gap);
    }
  };

  // Lifted garment sideways turn drag handlers
  const handleTurnPointerDown = (event) => {
    if (!selectedId || addPhase === 'adding' || addPhase === 'added') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.stopPropagation();
    const ins = inspectRef.current;
    ins.turnDragging = true;
    ins.turnPointerId = event.pointerId;
    ins.turnStartX = event.clientX;
    ins.turnStartRot = ins.rotationY;
    ins.turnStartIsBack = isBackView;
    setIsTurning(true);

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleTurnPointerMove = (event) => {
    const ins = inspectRef.current;
    if (!ins.turnDragging || ins.turnPointerId !== event.pointerId) return;

    const dx = event.clientX - ins.turnStartX;

    if (reducedMotion) {
      const nextIsBack = Math.abs(dx) > 48 ? !ins.turnStartIsBack : ins.turnStartIsBack;
      if (nextIsBack !== isBackView) {
        setIsBackView(nextIsBack);
      }
      return;
    }

    const nextRot = clamp(ins.turnStartRot + dx * 0.62, -20, 200);
    ins.rotationY = nextRot;

    if (liftedCardRef.current) {
      gsap.set(liftedCardRef.current, { rotationY: nextRot });
    }

    const showingBackNow = nextRot >= 90;
    if (showingBackNow !== isBackView) {
      setIsBackView(showingBackNow);
    }
  };

  const handleTurnPointerUp = (event) => {
    const ins = inspectRef.current;
    if (!ins.turnDragging || ins.turnPointerId !== event.pointerId) return;

    ins.turnDragging = false;
    ins.turnPointerId = null;
    setIsTurning(false);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore
    }

    if (reducedMotion) return;

    const snapBack = ins.rotationY >= 90;
    const snapTarget = snapBack ? 180 : 0;
    ins.rotationY = snapTarget;
    setIsBackView(snapBack);

    if (liftedCardRef.current) {
      gsap.to(liftedCardRef.current, {
        rotationY: snapTarget,
        duration: 0.42,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  };

  const buttonLabel =
    addPhase === 'adding' ? 'Adding' : addPhase === 'added' ? 'Added' : 'Add to tote';

  return (
    <section
      id="top"
      ref={sectionRef}
      className="rail-section"
      aria-label="New season clothes rail"
    >
      <div
        ref={stageRef}
        className={[
          'rail-stage',
          isRailDragging ? 'is-dragging' : '',
          selectedId ? 'is-inspecting' : '',
          finePointer && !selectedId ? 'has-custom-cursor' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        tabIndex={0}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        onPointerEnter={() => {
          physRef.current.hoveringStage = true;
          syncCursor();
        }}
        onPointerLeave={() => {
          physRef.current.hoveringStage = false;
          physRef.current.hoveredIndex = null;
          syncCursor();
        }}
        onWheel={handleStageWheel}
        onKeyDown={handleStageKeyDown}
        style={{
          '--garment-width': `${metrics.garmentWidth}px`,
          '--rail-gap': `${metrics.gap}px`,
          '--rail-pad': `${metrics.pad}px`,
        }}
      >
        {/* Hang it back control when inspecting */}
        {selectedId && (
          <div className="rail-hang-back-row">
            <button
              type="button"
              className="hang-back-btn"
              onClick={closeGarment}
              onPointerEnter={() => onCursorChange(null)}
            >
              Hang it back
            </button>
          </div>
        )}

        {/* Rail track with 8 garments */}
        <div
          className="rail-viewport"
          style={
            metrics.isMobile && selectedId
              ? { minHeight: `${Math.round(Math.min(280, (window.innerWidth || 375) * 0.66) * (4 / 3)) + 28}px` }
              : undefined
          }
        >
          {/* Top horizontal steel rail bar locked to garment hooks */}
          <div ref={railBarRef} className="rail-bar" aria-hidden="true" />
          <div ref={trackRef} className="rail-track" role="list" aria-label="Hanging garments">
            {GARMENTS.map((garment, index) => {
              const isAdded = addedIds.has(garment.id);
              const isClip = garment.hangerImage === SHARED_ASSETS.hangerClip.file;
              const hangerAlt = isClip
                ? SHARED_ASSETS.hangerClip.alt
                : SHARED_ASSETS.hanger.alt;
              const offset = garment.hangerOffset || { x: 0, y: 15 };

              return (
                <div
                  key={garment.id}
                  ref={(el) => {
                    slotRefs.current[index] = el;
                  }}
                  className={`rail-slot${isAdded ? ' is-added' : ''}`}
                  role="listitem"
                >
                  <div
                    ref={(el) => {
                      slotInnerRefs.current[index] = el;
                    }}
                    className="hung-piece"
                    style={{ transformOrigin: '50% -6px' }}
                  >
                    <div className="hung-hanger-layer" aria-hidden="true">
                      <AssetFrame
                        file={garment.hangerImage}
                        alt={hangerAlt}
                        variant="hanger"
                      />
                    </div>

                    {isAdded ? (
                      <div
                        className="rail-slot-hanger"
                        aria-label={`${garment.name} added to tote`}
                      >
                        <div className="rail-slot-hanger-status">In tote</div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="rail-slot-button"
                        aria-label={`Inspect ${garment.name}, ${formatPrice(garment.price)}`}
                        onClick={() => {
                          if (!physRef.current.moved) {
                            openGarment(index);
                          }
                        }}
                        onPointerEnter={() => {
                          physRef.current.hoveredIndex = index;
                          syncCursor();
                        }}
                        onPointerLeave={() => {
                          if (physRef.current.hoveredIndex === index) {
                            physRef.current.hoveredIndex = null;
                            syncCursor();
                          }
                        }}
                      >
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
                        <div className="rail-slot-caption" aria-hidden="true">
                          <span className="rail-slot-name">{garment.name}</span>
                          <span className="rail-slot-price">{formatPrice(garment.price)}</span>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lifted garment inspection layer (hanger behind, garment in front) */}
        {selectedGarment && (
          <div ref={liftedLayerRef} className="lifted-garment-layer">
            <div
              ref={liftedShadowRef}
              className={[
                'lifted-garment-shadow',
                finePointer && addPhase === 'idle' ? 'has-custom-cursor' : '',
                isTurning ? 'is-turning' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="region"
              aria-label={`Interactive ${selectedGarment.name} view. Drag sideways to turn.`}
              onPointerDown={handleTurnPointerDown}
              onPointerMove={handleTurnPointerMove}
              onPointerUp={handleTurnPointerUp}
              onPointerCancel={handleTurnPointerUp}
              onPointerEnter={() => {
                physRef.current.hoveringLifted = addPhase === 'idle';
                syncCursor();
              }}
              onPointerLeave={() => {
                physRef.current.hoveringLifted = false;
                syncCursor();
              }}
            >
              <div className="hung-piece">
                <div className="hung-hanger-layer" aria-hidden="true">
                  <AssetFrame
                    file={selectedGarment.hangerImage}
                    alt=""
                    variant="hanger"
                  />
                </div>

                <div
                  ref={liftedGarmentRef}
                  className="hung-garment-layer"
                  style={{
                    paddingTop: `${selectedGarment.hangerOffset?.y ?? 15}%`,
                    marginLeft: `${selectedGarment.hangerOffset?.x ?? 0}%`,
                  }}
                >
                  {reducedMotion ? (
                    <div style={{ position: 'relative' }}>
                      <div
                        style={{
                          opacity: isBackView ? 0 : 1,
                          transition: 'opacity 240ms ease',
                        }}
                      >
                        <AssetFrame
                          file={selectedGarment.frontImage}
                          alt={`${selectedGarment.name} front view`}
                          variant="garment"
                          label={`${selectedGarment.name} (Front)`}
                          swatchHint={selectedGarment.swatchHint}
                        />
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          opacity: isBackView ? 1 : 0,
                          transition: 'opacity 240ms ease',
                        }}
                      >
                        <AssetFrame
                          file={selectedGarment.backImage}
                          alt={`${selectedGarment.name} back view`}
                          variant="garment"
                          label={`${selectedGarment.name} (Back)`}
                          swatchHint={selectedGarment.swatchHint}
                        />
                      </div>
                    </div>
                  ) : (
                    <div ref={liftedCardRef} className="lifted-garment-card">
                      <div className="lifted-garment-face">
                        <AssetFrame
                          file={selectedGarment.frontImage}
                          alt={`${selectedGarment.name} front view`}
                          variant="garment"
                          label={`${selectedGarment.name} (Front)`}
                          swatchHint={selectedGarment.swatchHint}
                        />
                      </div>
                      <div className="lifted-garment-face lifted-garment-face--back">
                        <AssetFrame
                          file={selectedGarment.backImage}
                          alt={`${selectedGarment.name} back view`}
                          variant="garment"
                          label={`${selectedGarment.name} (Back)`}
                          swatchHint={selectedGarment.swatchHint}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedGarment && (
          <WornPreview
            garment={selectedGarment}
            isBack={isBackView}
            busy={addPhase !== 'idle'}
            onFace={(back) => {
              // keep the garment card and the button label in step with the model
              setIsBackView(back);
              inspectRef.current.rotationY = back ? 180 : 0;
              if (liftedCardRef.current) {
                gsap.set(liftedCardRef.current, { rotationY: back ? 180 : 0 });
              }
            }}
          />
        )}

        {/* Right Product Detail Panel */}
        {selectedGarment && (
          <aside
            ref={panelRef}
            className="detail-panel"
            aria-label={`${selectedGarment.name} details`}
            onPointerEnter={() => {
              physRef.current.hoveringLifted = false;
              onCursorChange(null);
            }}
          >
            <p className="eyebrow detail-category">{selectedGarment.category}</p>
            <h2 className="detail-title">{selectedGarment.name}</h2>
            <p className="detail-meta-line">{selectedGarment.shortDetails}</p>
            <p className="detail-price">{formatPrice(selectedGarment.price)}</p>
            <p className="detail-description">{selectedGarment.description}</p>
            <p className="detail-fabric">{selectedGarment.fabric}</p>

            <hr className="detail-rule" />

            <span className="eyebrow detail-size-label" id="size-group-label">
              Size
            </span>
            <div className="size-row" role="radiogroup" aria-labelledby="size-group-label">
              {selectedGarment.sizes.map((size) => {
                const isSelected = selectedSizeById[selectedGarment.id] === size;
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`size-box${isSelected ? ' is-selected' : ''}`}
                    onClick={() =>
                      setSelectedSizeById((prev) => ({
                        ...prev,
                        [selectedGarment.id]: size,
                      }))
                    }
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <div className="detail-actions">
              <button
                ref={addButtonRef}
                type="button"
                disabled={addPhase !== 'idle'}
                className={[
                  'btn-flat btn-primary',
                  addPhase === 'adding' ? 'is-adding' : '',
                  addPhase === 'added' ? 'is-added' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={handleAddToTote}
              >
                {buttonLabel}
              </button>

              <button
                type="button"
                className="btn-flat btn-secondary"
                disabled={addPhase === 'adding' || addPhase === 'added'}
                onClick={handleToggleFlip}
              >
                {isBackView ? 'See the front' : 'See the back'}
              </button>
            </div>

            <p className="detail-hint">
              Drag sideways to flip the garment.
              <br />
              Esc puts it back on the rail.
            </p>
          </aside>
        )}
      </div>

      {/* Large Hero Heading below the rail */}
      <div className={`rail-footer${selectedId ? ' is-hidden' : ''}`}>
        <div className="rail-controls-left">
          <div className="rail-arrow-group" role="group" aria-label="Scroll rail">
            <button
              type="button"
              className="rail-arrow-btn"
              aria-label="Pull rail left"
              disabled={railEdgeState.atStart}
              onClick={() => impulseRail(metrics.garmentWidth + metrics.gap)}
            >
              &#8592;
            </button>
            <button
              type="button"
              className="rail-arrow-btn"
              aria-label="Pull rail right"
              disabled={railEdgeState.atEnd}
              onClick={() => impulseRail(-(metrics.garmentWidth + metrics.gap))}
            >
              &#8594;
            </button>
          </div>
          <span className="eyebrow muted">{GARMENTS.length} pieces on the rail</span>
        </div>

        <h1 ref={headingRef} className="rail-heading">
          {SITE_CONFIG.heroHeading}
        </h1>

        <p ref={sublineRef} className="eyebrow rail-subline">
          {SITE_CONFIG.heroSubline}
        </p>
      </div>

      {/* Tote bag layered behind and in front of the flying garment */}
      <div ref={toteBackRef} className="tote-stage" aria-hidden="true">
        <div className="tote-back-rim">
          <ToteBackLayer status={toteStatus} />
        </div>
      </div>

      {flyingGarment && (
        <div
          ref={flyingRef}
          className="flying-garment"
          style={{ width: flyingGarment.width, height: flyingGarment.height }}
          aria-hidden="true"
        >
          <AssetFrame
            file={
              flyingGarment.back
                ? flyingGarment.garment.backImage
                : flyingGarment.garment.frontImage
            }
            alt=""
            variant="garment"
            label={flyingGarment.garment.name}
            swatchHint={flyingGarment.garment.swatchHint}
          />
        </div>
      )}

      <div ref={toteFrontRef} className="tote-front-layer" aria-hidden="true">
        <ToteFrontLayer status={toteStatus} />
      </div>
    </section>
  );
}
