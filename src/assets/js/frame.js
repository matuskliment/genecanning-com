/**
 * "See the frame" — the seasonal frame, on this page.
 *   <a href="#frame-dialog" data-gc-frame="frame-dialog">See the frame</a>
 *   <dialog id="frame-dialog">…</dialog>
 */

export function initFrame() {
  for (const link of document.querySelectorAll('[data-gc-frame]')) {
    if (link.dataset.gcFrameBound) continue;
    const dialog = document.getElementById(link.getAttribute('data-gc-frame'));
    if (!dialog || typeof dialog.showModal !== 'function') continue;
    link.dataset.gcFrameBound = '1';
    setup(link, dialog);
  }
}

function setup(link, dialog) {
  const closeBtn = dialog.querySelector('[data-gc-frame-close]');

  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (!dialog.open) dialog.showModal();
    closeBtn?.focus();
  });

  closeBtn?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !dialog.open) return;
    event.preventDefault();
    dialog.close();
  });

  dialog.addEventListener('close', () => link.focus());
}
