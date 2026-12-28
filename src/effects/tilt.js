// Pointer-driven 3D tilt for glass cards. Mouse only; off for reduced motion.
// Uses one delegated listener, so cards that React adds later work too.
const TARGETS = '.category-panel';
const MAX_DEG = 7;

const canTilt = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let active = null;

function reset() {
  if (!active) return;
  ['--rx', '--ry', '--px', '--py', '--gx', '--gy'].forEach((name) =>
    active.style.removeProperty(name)
  );
  active = null;
}

document.addEventListener(
  'pointermove',
  (event) => {
    const card = event.target.closest?.(TARGETS) || null;
    if (card !== active) reset();
    if (!card || !canTilt()) return;
    active = card;

    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    card.style.setProperty('--ry', `${(x * MAX_DEG).toFixed(2)}deg`);
    card.style.setProperty('--rx', `${(-y * MAX_DEG).toFixed(2)}deg`);
    card.style.setProperty('--px', `${(x * 10).toFixed(1)}px`);
    card.style.setProperty('--py', `${(y * 8).toFixed(1)}px`);
    card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
    card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
  },
  { passive: true }
);

document.documentElement.addEventListener('pointerleave', reset);
