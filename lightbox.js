/* ─────────────────────────────────────────
   PHOTO VIEWER (shared by the homepage and /modeling/)

   Lightbox.open(items, index, opener) shows items[index] full screen.
   items: [{ src, alt, caption }]. opener: the element to refocus on close.

   It behaves like a modal dialog: focus moves to Close, Tab stays inside,
   Escape closes, the page behind is inert and can't scroll, and focus
   returns to the photo that opened it. Arrow keys and swipes move between
   photos, and the neighbours are preloaded so the next one is instant.
   Opening adds a history entry, so a phone's Back button closes the
   viewer instead of leaving the page.
───────────────────────────────────────── */
window.Lightbox = (function () {
  const lb = document.getElementById('lightbox');
  if (!lb) return null;
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  const btnClose = document.getElementById('lightboxClose');
  const btnPrev = document.getElementById('lightboxPrev');
  const btnNext = document.getElementById('lightboxNext');

  let items = [], index = 0, opener = null, closeTimer = null, pushed = false;

  function preload(i) {
    const it = items[(i + items.length) % items.length];
    if (it) { const p = new Image(); p.src = it.src; }
  }

  function render() {
    const it = items[index];
    img.src = it.src;
    img.alt = it.alt || '';
    const count = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    cap.textContent = [count, it.caption].filter(Boolean).join('  ·  ');
    btnPrev.hidden = btnNext.hidden = items.length < 2;
    preload(index + 1); preload(index - 1);
  }

  function setBackgroundInert(on) {
    for (const el of document.body.children) {
      if (el !== lb && el.tagName !== 'SCRIPT') el.inert = on;
    }
    document.documentElement.classList.toggle('scroll-locked', on);
  }

  function open(list, i, from) {
    if (!list.length) return;
    clearTimeout(closeTimer);
    items = list; index = i; opener = from || document.activeElement;
    render();
    lb.hidden = false;
    setBackgroundInert(true);
    requestAnimationFrame(() => lb.classList.add('open'));
    btnClose.focus();
    if (!pushed) { history.pushState({ lightbox: true }, '', '#photo'); pushed = true; }
  }

  // Close buttons and Escape go "back", which removes the #photo entry;
  // the popstate handler then does the actual closing.
  function close() {
    if (lb.hidden) return;
    if (pushed) { history.back(); return; }
    hide();
  }

  window.addEventListener('popstate', () => {
    if (!pushed) return;
    pushed = false;
    hide();
  });

  function hide() {
    if (lb.hidden) return;
    lb.classList.remove('open');
    setBackgroundInert(false);
    // Wait for the fade-out before hiding, so the exit is as smooth as the entry.
    closeTimer = setTimeout(() => { lb.hidden = true; img.removeAttribute('src'); }, 200);
    if (opener && opener.focus) opener.focus();
  }

  function shift(dir) {
    if (items.length < 2) return;
    index = (index + dir + items.length) % items.length;
    render();
  }

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', e => { e.stopPropagation(); shift(-1); });
  btnNext.addEventListener('click', e => { e.stopPropagation(); shift(1); });
  // A click on the dark backdrop (not the photo or a button) closes it.
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lightbox-figure')) close(); });

  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') shift(-1);
    else if (e.key === 'ArrowRight') shift(1);
    else if (e.key === 'Tab') {
      // Keep focus inside the viewer.
      const f = [btnClose, btnPrev, btnNext].filter(b => !b.hidden);
      const at = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  let startX = 0;
  lb.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) shift(dx < 0 ? 1 : -1);
  }, { passive: true });

  return { open, close };
})();
