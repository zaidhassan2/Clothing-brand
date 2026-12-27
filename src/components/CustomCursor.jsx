import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export default function CustomCursor({ label, reducedMotion }) {
  const cursorRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setEnabled(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return undefined;
    const el = cursorRef.current;

    const xTo = gsap.quickTo(el, 'x', {
      duration: reducedMotion ? 0.01 : 0.22,
      ease: 'power3.out',
    });
    const yTo = gsap.quickTo(el, 'y', {
      duration: reducedMotion ? 0.01 : 0.22,
      ease: 'power3.out',
    });

    const onPointerMove = (event) => {
      if (event.pointerType === 'touch') return;
      xTo(event.clientX);
      yTo(event.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [enabled, reducedMotion]);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return;
    const el = cursorRef.current;

    if (label) {
      gsap.to(el, {
        opacity: 1,
        scale: 1,
        duration: reducedMotion ? 0.05 : 0.2,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    } else {
      gsap.to(el, {
        opacity: 0,
        scale: 0.72,
        duration: reducedMotion ? 0.05 : 0.16,
        ease: 'power2.in',
        overwrite: 'auto',
      });
    }
  }, [enabled, label, reducedMotion]);

  if (!enabled) return null;

  return (
    <div ref={cursorRef} className="custom-cursor" aria-hidden="true">
      {label || ''}
    </div>
  );
}
