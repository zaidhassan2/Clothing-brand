// One "into the bag" movement, shared by every add button.
// The item lifts above the bag's opening, then drops straight in and is cut off at
// the rim, so it never looks as if it is passing behind the bag.
import gsap from 'gsap';
import { SITE_CONFIG } from '../config.js';
import { SHARED_ASSETS } from '../data/catalog.js';

const RIM = 0.38; // the opening, as a fraction of the tote picture's height
const SPLIT = 0.62; // share of the movement spent reaching the opening

export function getBag(toteElement) {
  const width = toteElement.offsetWidth || 240;
  const height = toteElement.offsetHeight || 252;
  return {
    width,
    height,
    centerX: window.innerWidth / 2,
    rim: window.innerHeight - height + 12 + height * RIM,
  };
}

// Place the flying element for progress t (0..1). `from` is its starting rectangle.
export function moveIntoBag(element, t, from, bag, { offsetX = 0, tilt = -14 } = {}) {
  const endScale = Math.min(1, (bag.width * 0.42) / from.width, (bag.height * 0.48) / from.height);
  const startX = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  const endX = bag.centerX + offsetX;
  const itemHeight = from.height * endScale;
  const above = bag.rim - itemHeight / 2 - 14;
  const inside = bag.rim + itemHeight / 2 + 4;

  let x;
  let y;
  let scale = endScale;
  let turn = 0;
  let hidden = 0;

  if (t < SPLIT) {
    const k = t / SPLIT;
    const inv = 1 - k;
    const peak = Math.min(startY, above) - 80;
    x = inv * inv * startX + 2 * inv * k * ((startX + endX) / 2) + k * k * endX;
    y = inv * inv * startY + 2 * inv * k * peak + k * k * above;
    scale = 1 + (endScale - 1) * k;
    turn = tilt * Math.sin(Math.PI * k);
  } else {
    x = endX;
    y = above + (inside - above) * ((t - SPLIT) / (1 - SPLIT));
    hidden = Math.max(0, Math.min(1, (y + itemHeight / 2 - bag.rim) / itemHeight));
  }

  element.style.clipPath = hidden > 0 ? `inset(0 0 ${(hidden * 100).toFixed(1)}% 0)` : 'none';
  element.style.transform = `translate3d(${(x - from.width / 2).toFixed(1)}px, ${(y - from.height / 2).toFixed(1)}px, 0) rotate(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
}

const make = (className, parent) => {
  const element = document.createElement('div');
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  parent.appendChild(element);
  return element;
};

const picture = (src, className, parent) => {
  const image = document.createElement('img');
  image.src = src;
  image.alt = '';
  image.className = className;
  parent.appendChild(image);
  return image;
};

// For buttons that have no tote of their own (the product grid).
export function tossIntoTote(sourceImage, onLand) {
  if (!sourceImage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onLand();
    return;
  }

  const tote = `/images/${SHARED_ASSETS.tote.file}`;
  const back = make('tote-stage', document.body);
  picture(tote, 'asset-img', make('asset-frame asset-frame--tote', make('tote-back-rim', back)));

  const flyer = make('flying-garment', document.body);
  const rect = sourceImage.getBoundingClientRect();
  flyer.style.width = `${rect.width}px`;
  flyer.style.height = `${rect.height}px`;
  picture(sourceImage.currentSrc || sourceImage.src, 'flying-picture', flyer);

  const front = make('tote-front-layer', document.body);
  const frame = make('asset-frame asset-frame--tote', front);
  picture(tote, 'asset-img', make('tote-front-mask', frame));
  make('tote-wordmark', frame).textContent = SITE_CONFIG.brandName;

  const from = { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  const bag = getBag(back);
  const state = { t: 0 };
  moveIntoBag(flyer, 0, from, bag);

  const layers = [back, front];
  gsap
    .timeline({
      onComplete: () => [back, flyer, front].forEach((element) => element.remove()),
    })
    .fromTo(
      layers,
      { xPercent: -50, x: 0, yPercent: 118, y: 0, opacity: 1 },
      { xPercent: -50, x: 0, yPercent: 4, y: 0, duration: 0.42, ease: 'power3.out' },
      0
    )
    .to(
      state,
      {
        t: 1,
        duration: 0.95,
        ease: 'power1.inOut',
        onUpdate: () => moveIntoBag(flyer, state.t, from, bag),
      },
      0.2
    )
    .to(layers, { yPercent: 9, duration: 0.13, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.1)
    .call(onLand, null, 1.2)
    .to(layers, { yPercent: 118, duration: 0.45, ease: 'power3.in' }, 1.55);
}
