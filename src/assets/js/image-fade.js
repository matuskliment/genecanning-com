/**
 * Images fade in from their own colours.
 *
 * Markup:
 *   <span class="gc-img" style="--gc-lqip-color:#8a7a5c; --gc-lqip:url(data:image/jpeg;base64,…)">
 *     <img src="…" width="800" height="640" alt="…" loading="lazy" data-gc-fade>
 *   </span>
 *
 * The wrapper paints the tiny placeholder (or the average colour) at the
 * image's final size. A picture that is still downloading is marked
 * .is-waiting and fades in over 200ms once loaded. Pictures that are
 * already loaded (cached) stay visible, with no fade and no hide.
 */

export function initImageFade(scope = document) {
  for (const img of scope.querySelectorAll('img[data-gc-fade]:not(.is-loaded)')) {
    if (img.complete && img.naturalWidth) {
      img.classList.add('is-loaded');
      continue;
    }
    img.classList.add('is-waiting');
    const show = () => {
      img.classList.remove('is-waiting');
      img.classList.add('is-loaded');
    };
    img.addEventListener('load', show, { once: true });
    // On error, reveal anyway so the alt text is visible.
    img.addEventListener('error', show, { once: true });
  }
}
