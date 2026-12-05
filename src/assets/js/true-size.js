/**
 * "See it at true size" — the painting drawn to scale on a bright wall
 * beside an armchair, so collectors understand what 48″ × 86″ means in a room.
 * An optional second button swaps in a comparison size (e.g. an 8″ × 10″
 * field sketch) and the painting glides to the new size over 450ms.
 *
 * Markup:
 *   <button type="button" class="gc-tool" data-gc-true-size-toggle
 *           aria-controls="true-size" aria-expanded="false">See it at true size</button>
 *
 *   <section id="true-size" class="gc-ts" data-gc-true-size hidden
 *            data-width-in="86" data-height-in="48"
 *            data-size-label="48″ × 86″"
 *            data-src="/img/treetop-leopard-1200.jpg"
 *            data-title="Treetop Leopard"
 *            data-compare-width-in="10" data-compare-height-in="8"
 *            data-compare-label="8″ × 10″ field sketch"
 *            data-compare-src="/img/potter-creek-400.jpg"></section>
 *
 * Only data-width-in and data-height-in are required. Everything inside the
 * section is generated. Without JS the section stays hidden and the toggle
 * button should be hidden too (give it the `hidden` attribute in markup; the
 * script reveals it).
 */

import { reducedMotion } from './motion-utils.js';

const CHAIR = { w: 34 };            // inches, the armchair in the photograph
const HANG_CENTRE = 57;             // gallery hanging height, inches from floor
// The room photograph, and where the armchair and empty wall sit inside it.
const PHOTO = { w: 1024, h: 575 };
const CHAIR_PX = 222;               // 34″ on this photo, measured from the loveseat
const FLOOR_Y = 478;                // wall/floor line
const WALL = { left: 750, right: 1016, top: 10 };
const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** 86 → "7′ 2″" ; 30 → "30″" */
function feet(inches) {
  if (inches < 36) return `${Math.round(inches)}″`;
  const ft = Math.floor(inches / 12);
  const rem = Math.round(inches - ft * 12);
  return rem ? `${ft}′ ${rem}″` : `${ft}′`;
}

export function initTrueSize() {
  for (const panel of document.querySelectorAll('[data-gc-true-size]')) {
    if (panel.dataset.gcBound) continue;
    panel.dataset.gcBound = '1';
    setup(panel);
  }
}

function setup(panel) {
  const d = panel.dataset;
  const main = { w: num(d.widthIn), h: num(d.heightIn) };
  if (!main.w || !main.h) {
    console.warn('[gc] true-size: data-width-in and data-height-in are required', panel);
    return;
  }
  const compare = num(d.compareWidthIn) && num(d.compareHeightIn)
    ? { w: num(d.compareWidthIn), h: num(d.compareHeightIn) }
    : null;
  const title = d.title || 'This painting';
  const sizeLabel = d.sizeLabel || `${main.h}″ × ${main.w}″`;

  const pxPerIn = CHAIR_PX / CHAIR.w;
  const pct = (px, of) => `${((px / of) * 100).toFixed(3)}%`;
  const place = ({ w, h }) => {
    const widthPx = w * pxPerIn;
    const heightPx = h * pxPerIn;
    let top = FLOOR_Y - HANG_CENTRE * pxPerIn - heightPx / 2;
    const maxBottom = FLOOR_Y - 8;
    if (top < WALL.top) top = WALL.top;
    if (top + heightPx > maxBottom) top = Math.max(WALL.top, maxBottom - heightPx);
    let left = (WALL.left + WALL.right) / 2 - widthPx / 2;
    const open = WALL.right - WALL.left;
    if (widthPx <= open) {
      if (left < WALL.left) left = WALL.left;
      if (left + widthPx > WALL.right) left = WALL.right - widthPx;
    } else {
      left = WALL.left;
    }
    return {
      left: pct(left, PHOTO.w),
      top: pct(top, PHOTO.h),
      width: pct(widthPx, PHOTO.w),
      height: pct(heightPx, PHOTO.h),
    };
  };

  panel.innerHTML = `
    <div class="gc-ts-head">
      <h2>At true size, on a wall</h2>
      ${compare ? `<div class="gc-ts-switch" role="group" aria-label="Choose size to show">
        <button type="button" class="gc-tool" data-which="main" aria-pressed="true">This painting · ${sizeLabel}</button>
        <button type="button" class="gc-tool" data-which="compare" aria-pressed="false">Compare · ${d.compareLabel || `${compare.h}″ × ${compare.w}″`}</button>
      </div>` : ''}
    </div>
    <div class="gc-ts-scene">
      <img class="gc-ts-room" src="/assets/true-size-room.png" alt="" width="${PHOTO.w}" height="${PHOTO.h}">
      <div class="gc-ts-art" role="img"></div>
    </div>
    <p class="gc-ts-caption" aria-live="polite"></p>`;

  const art = panel.querySelector('.gc-ts-art');
  const caption = panel.querySelector('.gc-ts-caption');

  const show = (which) => {
    const isCompare = which === 'compare' && compare;
    const dims = isCompare ? compare : main;
    Object.assign(art.style, place(dims));
    const src = isCompare ? d.compareSrc : d.src;
    art.style.backgroundImage = src ? `url("${src}")` : 'none';
    art.style.backgroundSize = 'cover';
    art.style.backgroundPosition = 'center';
    const label = isCompare ? (d.compareLabel || `${compare.h}″ × ${compare.w}″`) : `${title}, ${sizeLabel}`;
    art.setAttribute('aria-label', `${label}, shown to scale beside an armchair`);
    caption.textContent = isCompare
      ? `${d.compareLabel || 'The comparison piece'}, at the same scale. Centred ${HANG_CENTRE}″ from the floor, beside an armchair about ${CHAIR.w}″ wide.`
      : `${title} is ${feet(main.w)} wide and ${feet(main.h)} tall. Hung at gallery height, centred ${HANG_CENTRE}″ from the floor, beside an armchair about ${CHAIR.w}″ wide.`;
    for (const b of panel.querySelectorAll('[data-which]')) {
      b.setAttribute('aria-pressed', String(b.dataset.which === (isCompare ? 'compare' : 'main')));
    }
  };

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-which]');
    if (b) show(b.dataset.which);
  });
  show('main');

  // Toggle button(s) that control this panel.
  const toggles = panel.id
    ? document.querySelectorAll(`[data-gc-true-size-toggle][aria-controls="${panel.id}"]`)
    : [];
  for (const t of toggles) {
    t.hidden = false;
    t.addEventListener('click', () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      for (const other of toggles) other.setAttribute('aria-expanded', String(opening));
      if (opening) {
        panel.classList.remove('gc-reveal');
        void panel.offsetWidth; // restart the reveal animation
        panel.classList.add('gc-reveal');
        const r = panel.getBoundingClientRect();
        if (r.bottom > window.innerHeight) {
          panel.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
        }
      }
    });
  }
}
