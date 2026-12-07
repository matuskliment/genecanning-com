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
const PHOTO = { w: 1024, h: 597 };
const CHAIR_PX = 196;               // 34″ armchair, measured across the seat
const FLOOR_Y = 490;                // wall/floor line
const WALL = { left: 420, right: 1008, top: 12 };
const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Catalog inches follow the caption, which lists the shorter side first.
 * That matches a horizontal painting (height × width) and turns a vertical
 * one sideways. The photograph is how the work actually hangs: when its
 * orientation disagrees with the inches, swap the two measurements so the
 * longer side is the height. The inch values themselves stay the same.
 */
function alignToPhoto(dims, photoW, photoH) {
  if (!dims || !photoW || !photoH) return dims;
  const inchesLandscape = dims.w >= dims.h;
  const photoLandscape = photoW >= photoH;
  if (inchesLandscape === photoLandscape) return dims;
  return { w: dims.h, h: dims.w };
}

/**
 * After the orientation is corrected, a few pictures are still taller than
 * the catalog rectangle. Cover would slice the top and bottom (My Twiga's
 * head). Keep the height and narrow the frame to the photograph so the
 * whole picture shows. Small differences stay on the catalog size.
 */
function hangSize(dims, photoW, photoH) {
  const oriented = alignToPhoto(dims, photoW, photoH);
  if (!photoW || !photoH || oriented === dims) return oriented;
  const photoAspect = photoW / photoH;
  const frameAspect = oriented.w / oriented.h;
  const cropsTopAndBottom = photoAspect < frameAspect && frameAspect / photoAspect - 1 > 0.15;
  if (!cropsTopAndBottom) return oriented;
  return { w: oriented.h * photoAspect, h: oriented.h };
}

function measurePhoto(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(
      img.naturalWidth > 0 && img.naturalHeight > 0
        ? { w: img.naturalWidth, h: img.naturalHeight }
        : null
    );
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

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
    if (left < WALL.left) left = WALL.left;
    if (left + widthPx > WALL.right) left = Math.max(WALL.left, WALL.right - widthPx);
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
  const photos = new Map();
  let showing = 'main';

  const show = (which, animate) => {
    showing = which;
    const isCompare = which === 'compare' && compare;
    const raw = isCompare ? compare : main;
    const src = (isCompare ? d.compareSrc : d.src) || '';
    const photo = photos.get(src);
    const dims = hangSize(raw, photo?.w, photo?.h);
    if (!animate) art.style.transition = 'none';
    Object.assign(art.style, place(dims));
    art.style.backgroundImage = src ? `url("${src}")` : 'none';
    art.style.backgroundSize = 'cover';
    art.style.backgroundPosition = 'center';
    if (!animate) {
      void art.offsetWidth;
      art.style.transition = '';
    }
    const label = isCompare ? (d.compareLabel || `${dims.h}″ × ${dims.w}″`) : `${title}, ${sizeLabel}`;
    art.setAttribute('aria-label', `${label}, shown to scale beside an armchair`);
    caption.textContent = isCompare
      ? `${d.compareLabel || 'The comparison piece'} is ${feet(dims.w)} wide and ${feet(dims.h)} tall, at the same scale. Centred ${HANG_CENTRE}″ from the floor, beside an armchair about ${CHAIR.w}″ wide.`
      : `${title} is ${feet(dims.w)} wide and ${feet(dims.h)} tall. Hung at gallery height, centred ${HANG_CENTRE}″ from the floor, beside an armchair about ${CHAIR.w}″ wide.`;
    for (const b of panel.querySelectorAll('[data-which]')) {
      b.setAttribute('aria-pressed', String(b.dataset.which === (isCompare ? 'compare' : 'main')));
    }
  };

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-which]');
    if (b) show(b.dataset.which, true);
  });
  // Keep the painting out of sight until its photo has been measured, so a
  // vertical work never flashes sideways in the landscape catalog frame.
  // visibility, not the hidden attribute: .gc-ts-art sets display:block,
  // which would override [hidden].
  if (d.src) art.style.visibility = 'hidden';
  show('main', false);

  const sources = [d.src, compare ? d.compareSrc : ''].filter(Boolean);
  for (const src of new Set(sources)) {
    measurePhoto(src).then((size) => {
      photos.set(src, size);
      const currentSrc = (showing === 'compare' && compare ? d.compareSrc : d.src) || '';
      if (src === currentSrc) show(showing, false);
      if (src === d.src) art.style.visibility = '';
    });
  }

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
