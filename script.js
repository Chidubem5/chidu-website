/* ═════════════════════════════════════════
   chidu.dev, one init function per feature.

   Shared helpers live at the top. Everything that reacts to scrolling goes
   through one passive listener and one requestAnimationFrame (see
   initScrollLoop), and every looping animation stops when nobody can see it.
═════════════════════════════════════════ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// Runs fn(isVisible) whenever el enters or leaves the viewport.
function watchVisibility(el, fn, rootMargin = '0px') {
  if (!el) return;
  new IntersectionObserver(([entry]) => fn(entry.isIntersecting), { rootMargin }).observe(el);
}


/* ─────────────────────────────────────────
   THEME: light 6am to 6pm, dark otherwise, unless the visitor picked one.
   The choice is saved, so the toggle wins over the clock on later visits.
───────────────────────────────────────── */
const THEME_KEY = 'themeOverride';

function initTheme() {
  const btn = $('#themeBtn');
  const auto = () => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 'light' : 'dark'; };
  const saved = localStorage.getItem(THEME_KEY);
  let override = saved === 'light' || saved === 'dark';

  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    // Keep the phone's browser bar in step with the page.
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    $$('meta[name="theme-color"]').forEach(m => m.setAttribute('content', bg));
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }

  apply(override ? saved : auto());
  btn.addEventListener('click', () => {
    override = true;
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    apply(next);
  });
  setInterval(() => { if (!override) apply(auto()); }, 60_000);
}


/* ─────────────────────────────────────────
   NAV DROPDOWN: click to open; closes on a link, an outside click,
   Escape (focus goes back to the button) or when focus leaves it.
───────────────────────────────────────── */
function initNav() {
  const toggle = $('#navToggle');
  const menu = $('#dropdownMenu');
  const wrap = $('#navDropdown');

  function setOpen(open, { refocus = false } = {}) {
    menu.classList.toggle('open', open);
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open && refocus) toggle.focus();
  }

  toggle.addEventListener('click', e => { e.stopPropagation(); setOpen(!menu.classList.contains('open')); });
  $$('.drop-link', menu).forEach(a => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) setOpen(false); });
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { e.stopPropagation(); setOpen(false, { refocus: true }); }
  });
  wrap.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget)) setOpen(false); });
}


/* ─────────────────────────────────────────
   TYPEWRITER ROTATOR: types a text, holds it, erases it, moves on.
   start/stop make it pausable (and it stops when off screen); show(i)
   jumps straight to a fully typed text. With reduced motion, texts
   appear whole instead of letter by letter.
───────────────────────────────────────── */
function createRotator(el, texts, { typeMs, eraseMs, holdMs, onTyped, onErase }) {
  let idx = 0, pos = 0, phase = 'type', timer = null, running = false;
  // The whole text is laid out from the start, with the untyped part
  // invisible, so words never jump to the next line while typing.
  el.innerHTML = '<span class="tw-typed"></span><span class="tw-rest"></span>';
  const [typed, rest] = el.children;
  const draw = () => { typed.textContent = texts[idx].slice(0, pos); rest.textContent = texts[idx].slice(pos); };

  const schedule = ms => { clearTimeout(timer); timer = setTimeout(step, ms); };
  function step() {
    if (!running) return;
    const text = texts[idx];
    if (phase === 'type') {
      pos = reduceMotion.matches ? text.length : pos + 1;
      draw();
      if (pos >= text.length) { phase = 'hold'; onTyped?.(idx); schedule(holdMs); }
      else schedule(typeMs);
    } else if (phase === 'hold') {
      phase = 'erase'; onErase?.(idx); schedule(350);
    } else {
      pos = reduceMotion.matches ? 0 : pos - 1;
      draw();
      if (pos <= 0) { idx = (idx + 1) % texts.length; phase = 'type'; schedule(typeMs * 4); }
      else schedule(eraseMs);
    }
  }

  return {
    start() { if (!running) { running = true; schedule(phase === 'hold' ? holdMs : 0); } },
    stop() { running = false; clearTimeout(timer); },
    // Show text i completely (used by Next and by Pause mid-typing).
    show(i = idx) {
      clearTimeout(timer);
      idx = (i + texts.length) % texts.length;
      pos = texts[idx].length; phase = 'hold';
      draw();
      onTyped?.(idx);
      if (running) schedule(holdMs);
    },
    get index() { return idx; },
  };
}


/* ─────────────────────────────────────────
   HERO: quote, nickname rotator, walk-in, parallax.
───────────────────────────────────────── */
// Change this one line to swap the quote under the name.
const HERO_QUOTE = '“Every time I thought God wasn’t there, I remembered the teacher was quiet during the test.”';

const heroState = { mx: 0, my: 0, cx: 0, cy: 0, settled: true };

function initHero() {
  const hero = $('#top');
  const fig = $('.hero-figure', hero);
  const name = $('.hero-name', hero);
  $('#heroQuote').textContent = HERO_QUOTE;

  // Nickname rotator: "Chidu" first, the rest shuffled.
  const rest = ['Chid', 'Cheetos', 'Cheetahbem', 'OrlandoBem', 'Dubem', 'Dube Dube', 'Chi Chi', 'Umi', 'Umizoomi', 'Gigabem', 'Supremebem'];
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const nickEl = $('#nicknameDisplay');
  const nick = createRotator(nickEl, ['Chidu', ...rest], { typeMs: 80, eraseMs: 45, holdMs: 1400 });
  const card = $('.hero-text', hero);
  let heroVisible = true, held = false;
  // Pauses while the visitor hovers or focuses the card; with reduced
  // motion it doesn't rotate at all and simply reads "Chidu".
  const syncNick = () => {
    const still = reduceMotion.matches;
    nickEl.classList.toggle('tw-done', still);
    if (still) { nick.stop(); nick.show(0); return; }
    heroVisible && !held && !document.hidden ? nick.start() : nick.stop();
  };
  card.addEventListener('pointerenter', () => { held = true; syncNick(); });
  card.addEventListener('pointerleave', () => { held = false; syncNick(); });
  card.addEventListener('focusin', () => { held = true; syncNick(); });
  card.addEventListener('focusout', () => { held = false; syncNick(); });
  reduceMotion.addEventListener('change', syncNick);
  watchVisibility(hero, v => { heroVisible = v; syncNick(); });
  document.addEventListener('visibilitychange', syncNick);

  // Walk-in: the figure first, then the name, text card and links (CSS delays).
  const reveal = () => {
    hero.classList.add('is-in');
    setTimeout(() => hero.classList.add('is-settled'), 1400);
  };
  if (fig.complete) requestAnimationFrame(reveal);
  else { fig.addEventListener('load', reveal, { once: true }); setTimeout(reveal, 1500); }

  // Parallax: the pointer sets a target and the figure eases toward it,
  // so it trails the mouse slightly instead of being glued to it.
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduceMotion.matches) return;
    heroState.mx = e.clientX / window.innerWidth - 0.5;
    heroState.my = e.clientY / window.innerHeight - 0.5;
    heroState.settled = false;
    requestScrollFrame();
  }, { passive: true });

  // Measure the hero only when its size changes, never inside the scroll loop.
  let heroH = hero.offsetHeight;
  new ResizeObserver(() => { heroH = hero.offsetHeight; }).observe(hero);

  heroState.paint = (scrollY) => {
    if (reduceMotion.matches) { fig.style.transform = ''; name.style.transform = ''; name.style.opacity = ''; return true; }
    const s = heroState;
    s.cx += (s.mx - s.cx) * 0.12;
    s.cy += (s.my - s.cy) * 0.12;
    const done = Math.abs(s.mx - s.cx) < 0.001 && Math.abs(s.my - s.cy) < 0.001;
    const h = heroH;
    if (scrollY > h) return done;   // off screen: nothing to paint
    const p = Math.min(1, Math.max(0, scrollY / h));
    fig.style.transform = `translate(${s.cx * -14}px, ${s.cy * -8 - p * 40}px) scale(${1 + p * 0.14})`;
    name.style.transform = `translate(${s.cx * 10}px, ${p * 120}px)`;
    name.style.opacity = hero.classList.contains('is-in') ? String(Math.max(0, 1 - p * 1.2)) : '';
    return done;
  };
}


/* ─────────────────────────────────────────
   ONE SCROLL LOOP: navbar shadow, progress bar, back-to-top and hero
   parallax all update in the same animation frame.
───────────────────────────────────────── */
let scrollFrameQueued = false;
function requestScrollFrame() {
  if (scrollFrameQueued) return;
  scrollFrameQueued = true;
  requestAnimationFrame(scrollFrame);
}

const scrollEls = {};
function scrollFrame() {
  scrollFrameQueued = false;
  const y = window.scrollY;
  const max = scrollEls.pageH - window.innerHeight;
  scrollEls.nav.classList.toggle('scrolled', y > 10);
  scrollEls.progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  scrollEls.top.classList.toggle('visible', y > 600);
  const settled = heroState.paint ? heroState.paint(y) : true;
  if (!settled) requestScrollFrame();   // keep easing the parallax until it lands
}

function initScrollLoop() {
  scrollEls.nav = $('#navbar');
  scrollEls.progress = $('#scrollProgress');
  scrollEls.top = $('#backToTop');
  scrollEls.pageH = document.documentElement.scrollHeight;
  new ResizeObserver(() => { scrollEls.pageH = document.documentElement.scrollHeight; requestScrollFrame(); }).observe(document.body);
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame, { passive: true });
  scrollEls.top.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    $('#main').focus({ preventScroll: true });
  });
  requestScrollFrame();
}


/* ─────────────────────────────────────────
   SCROLL-SPY: the About / Work / Play / Photos pills mark the chapter
   currently in the middle of the screen.
───────────────────────────────────────── */
function initScrollSpy() {
  const groups = {
    me: ['chapter-me', 'about', 'highlights', 'next'],
    work: ['chapter-work', 'physics', 'ai', 'splittank', 'projects', 'volunteering'],
    play: ['chapter-play', 'sports', 'anime', 'comedians', 'travel', 'books', 'quotes'],
    photos: ['photos'],
  };
  const groupOf = {};
  Object.entries(groups).forEach(([g, ids]) => ids.forEach(id => { groupOf[id] = g; }));
  const links = $$('.nav-links a[data-spy]');
  const set = g => links.forEach(a => {
    if (a.dataset.spy === g) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) set(groupOf[e.target.id] || null); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach(s => io.observe(s));
}


/* ─────────────────────────────────────────
   SCROLL REVEALS: blocks below the fold fade up as they arrive. Items in
   the same grid come in one after another (0, 50, 90, 120, 150ms) so a
   row reads as one motion instead of a single blink.
───────────────────────────────────────── */
const STAGGER = [0, 50, 90, 120, 150];

function initReveals() {
  const targets = $$('.gloss, .section-sub, .statement-text, .chapter-inner, .timeline li, .st-panel, .pub-card, .project-card, .anime-card, .book-card, .sub-heading');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });

  // Read every position first, then change classes (no read/write interleaving).
  const fold = window.innerHeight * 0.95;
  const below = targets.filter(el => el.getBoundingClientRect().top > fold);
  const perParent = new Map();
  below.forEach(el => {
    const n = perParent.get(el.parentElement) || 0;
    perParent.set(el.parentElement, n + 1);
    el.style.transitionDelay = `${STAGGER[Math.min(n % 5, STAGGER.length - 1)]}ms`;
    el.classList.add('fade-up');
    io.observe(el);
  });
}


/* ─────────────────────────────────────────
   PUBLICATIONS: "Show description" toggles.
───────────────────────────────────────── */
function setPubOpen(btn, open) {
  btn.setAttribute('aria-expanded', String(open));
  $('.pub-btn-text', btn).textContent = open ? 'Hide Description' : 'Show Description';
  btn.nextElementSibling.classList.toggle('open', open);
}

// Each publication has an id (#pub-apj-2021 …): opening one puts it in the
// address bar, and arriving with that address opens it.
function initPubToggles() {
  document.addEventListener('click', e => {
    const btn = e.target.closest('.pub-toggle');
    if (!btn) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    setPubOpen(btn, open);
    const card = btn.closest('.pub-card[id]');
    if (card) history.replaceState(null, '', open ? '#' + card.id : location.pathname + location.search);
  });
  const fromHash = () => {
    const card = location.hash.startsWith('#pub-') && document.getElementById(location.hash.slice(1));
    const btn = card && $('.pub-toggle', card);
    if (btn) setPubOpen(btn, true);
  };
  fromHash();
  window.addEventListener('hashchange', fromHash);
}


/* ─────────────────────────────────────────
   PROJECTS: the cards are in the HTML; this only swaps each fallback
   date for the repo's real last-push date from GitHub, and quietly
   keeps the fallback if GitHub can't be reached.
───────────────────────────────────────── */
const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });
async function hydrateProjectDates() {
  await Promise.all($$('.project-card[data-repo]').map(async card => {
    try {
      const res = await fetch(`https://api.github.com/repos/Chidubem5/${card.dataset.repo}`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data.pushed_at) return;
      $('.project-updated', card).textContent =
        monthYear.format(new Date(data.pushed_at));
    } catch (_) { /* keep the fallback date */ }
  }));
}


/* ─────────────────────────────────────────
   BOOK STARS: data-score="4.5" becomes full, half and empty stars.
   They're decorative; the "4.5 / 5" text next to them is what's read out.
───────────────────────────────────────── */
function renderStars(el, score) {
  const full = Math.floor(score);
  const half = score - full >= 0.1 && score - full < 0.9;
  const empty = 5 - full - (half ? 1 : 0);
  el.innerHTML = '<span class="star full">★</span>'.repeat(full) +
    (half ? '<span class="star half">★</span>' : '') +
    '<span class="star">★</span>'.repeat(empty);
}


/* ─────────────────────────────────────────
   QUOTES: a featured quote types out (Pause and Next buttons control it),
   and "See all" opens the whole list. The list in the HTML is the single
   source: add a quote there and the rotator picks it up.
───────────────────────────────────────── */
function initQuotes() {
  const section = $('#quotes');
  if (!section) return;
  const items = $$('#quoteList li').map(li => ({
    text: `“${$('q', li).textContent}”`,
    attr: $('.quote-list-attr', li)?.textContent || '',
  }));
  // Reserve the height of the longest quote so typing never pushes the page.
  $('#quoteSizer .quote-sizer-text').textContent = items.reduce((a, q) => (q.text.length > a.length ? q.text : a), '');
  const attrEl = $('#quoteAttr');
  const rot = createRotator($('#quoteDisplay'), items.map(q => q.text), {
    typeMs: 38, eraseMs: 20, holdMs: 5400,
    onTyped: i => { attrEl.textContent = items[i].attr; attrEl.classList.toggle('visible', !!items[i].attr); },
    onErase: () => attrEl.classList.remove('visible'),
  });

  const pauseBtn = $('#quotePause');
  let userPaused = false, inView = false;
  const sync = () => (inView && !userPaused && !document.hidden ? rot.start() : rot.stop());

  pauseBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.textContent = userPaused ? 'Play' : 'Pause';
    if (userPaused) rot.show();   // finish the current quote so it can be read
    sync();
  });
  $('#quoteNext').addEventListener('click', () => rot.show(rot.index + 1));
  watchVisibility(section, v => { inView = v; sync(); });
  document.addEventListener('visibilitychange', sync);

  const allBtn = $('#quoteAllBtn');
  const all = $('#quoteAll');
  const setAll = (open, { updateUrl = true } = {}) => {
    allBtn.setAttribute('aria-expanded', String(open));
    allBtn.textContent = open ? 'Hide the List' : `See All ${items.length}`;
    all.classList.toggle('open', open);
    if (updateUrl) history.replaceState(null, '', open ? '#all-quotes' : location.pathname + location.search);
  };
  allBtn.addEventListener('click', () => setAll(allBtn.getAttribute('aria-expanded') !== 'true'));
  // /#all-quotes opens straight to the list.
  if (location.hash === '#all-quotes') { setAll(true, { updateUrl: false }); section.scrollIntoView(); }
}


/* ─────────────────────────────────────────
   TRAVEL SLIDESHOW: a fixed-size stage (no resizing, so nothing below it
   jumps), crossfades between photos, keyboard-reachable dots, a Pause
   button, and autoplay only while it's on screen, not hovered or focused,
   and never with reduced motion.
───────────────────────────────────────── */
function initSlideshow() {
  const wrapper = $('.slideshow-wrapper');
  const track = $('#intl-track');
  if (!track) return;

  // Shuffle the slides so each visit starts somewhere different.
  const nodes = $$('.slide', track);
  for (let i = nodes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nodes[i], nodes[j]] = [nodes[j], nodes[i]];
  }
  nodes.forEach(n => track.appendChild(n));

  const slides = nodes;
  const total = slides.length;
  const dotsEl = $('#intl-dots');
  const pauseBtn = $('#intl-pause');
  let current = 0, timer = null, userPaused = reduceMotion.matches, hovered = false, inView = false;

  slides.forEach((s, i) => {
    s.classList.remove('active', 'shown');
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'slide');
    s.setAttribute('aria-label', `${i + 1} of ${total}`);
  });
  dotsEl.innerHTML = slides.map((_, i) =>
    `<button type="button" class="dot" aria-label="Photo ${i + 1} of ${total}"></button>`).join('');
  const dots = $$('.dot', dotsEl);

  // The blurred copy behind each photo uses its smallest version.
  function dressSlide(slide) {
    const img = $('.slide-img', slide);
    img.loading = 'eager';
    if (slide.dataset.dressed) return;
    const small = (img.getAttribute('srcset') || '').split(',')[0].trim().split(' ')[0] || img.getAttribute('src');
    $('.slide-img-wrap', slide).style.setProperty('--slide-bg', `url("${small}")`);
    slide.dataset.dressed = '1';
  }

  function goTo(i) {
    const prev = slides[current];
    current = (i + total) % total;
    const next = slides[current];
    if (prev !== next) {
      prev.classList.remove('active', 'shown');
      prev.classList.add('leaving');
      setTimeout(() => prev.classList.remove('leaving'), 320);
    }
    dressSlide(next);
    next.classList.add('active');
    void next.offsetWidth;   // apply the starting opacity before fading in
    next.classList.add('shown');
    slides.forEach((s, k) => s.setAttribute('aria-hidden', String(k !== current)));
    dots.forEach((d, k) => d.toggleAttribute('aria-current', k === current));
    dressSlide(slides[(current + 1) % total]);   // load the next photo early
  }

  const shouldPlay = () => !userPaused && !hovered && inView && !document.hidden;
  function sync() {
    clearInterval(timer);
    if (shouldPlay()) timer = setInterval(() => goTo(current + 1), 5000);
  }
  const manual = i => { goTo(i); sync(); };   // restart the 5s clock after a manual move

  $$('.slide-arrow', wrapper).forEach(b => b.addEventListener('click', () => manual(current + Number(b.dataset.dir))));
  dots.forEach((d, k) => d.addEventListener('click', () => manual(k)));
  pauseBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.textContent = userPaused ? 'Play' : 'Pause';
    sync();
  });
  if (userPaused) { pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.textContent = 'Play'; }

  wrapper.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
  wrapper.addEventListener('pointerleave', () => { hovered = false; sync(); });
  wrapper.addEventListener('focusin', () => { hovered = true; sync(); });
  wrapper.addEventListener('focusout', e => { if (!wrapper.contains(e.relatedTarget)) { hovered = false; sync(); } });
  watchVisibility(wrapper, v => { inView = v; sync(); });
  document.addEventListener('visibilitychange', sync);

  let startX = 0;
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) manual(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // Tap a photo to see it larger.
  const items = slides.map(s => {
    const img = $('.slide-img', s);
    return { src: img.dataset.full || img.src, alt: img.alt, caption: $('.slide-caption', s)?.textContent || '' };
  });
  slides.forEach((s, k) => {
    const img = $('.slide-img', s);
    img.addEventListener('click', () => window.Lightbox?.open(items, k, img));
  });

  goTo(0);
}


/* ─────────────────────────────────────────
   PHOTO GRID: each tile is a button that opens the photo viewer.
───────────────────────────────────────── */
function initPhotoGrid() {
  const tiles = $$('#photos .model-ph');
  const items = tiles.map(t => {
    const img = $('img', t);
    return { src: img.dataset.full || img.src, alt: img.alt, caption: '' };
  });
  tiles.forEach((t, i) => t.addEventListener('click', () => window.Lightbox?.open(items, i, t)));
}


/* ─────────────────────────────────────────
   SPLIT TANK ON PHONES: the three panels become a swipeable row; the dots
   under it follow the swipe and jump to a panel when tapped.
───────────────────────────────────────── */
function initSplitTankDots() {
  const row = $('.st-panels');
  if (!row) return;
  // On phones the row scrolls sideways, so it must be reachable by keyboard.
  const phone = window.matchMedia('(max-width: 640px)');
  const syncRow = () => {
    if (phone.matches) { row.tabIndex = 0; row.setAttribute('role', 'region'); row.setAttribute('aria-label', 'Split Tank steps'); }
    else { row.removeAttribute('tabindex'); row.removeAttribute('role'); row.removeAttribute('aria-label'); }
  };
  syncRow();
  phone.addEventListener('change', syncRow);
  const panels = $$('.st-panel', row);
  const dots = document.createElement('div');
  dots.className = 'st-dots';
  dots.innerHTML = panels.map((_, i) => `<button type="button" class="dot" aria-label="Show step ${i + 1}"></button>`).join('');
  row.after(dots);
  const buttons = $$('.dot', dots);
  const mark = i => buttons.forEach((b, k) => b.toggleAttribute('aria-current', k === i));
  mark(0);
  buttons.forEach((b, i) => b.addEventListener('click', () =>
    row.scrollTo({ left: panels[i].offsetLeft - row.offsetLeft, behavior: reduceMotion.matches ? 'auto' : 'smooth' })));
  let queued = false;
  row.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const w = panels[0].offsetWidth || 1;
      mark(Math.min(panels.length - 1, Math.round(row.scrollLeft / w)));
    });
  }, { passive: true });
}


/* ─────────────────────────────────────────
   CONTACT: copy-email card, and the form (sent through FormSubmit).
───────────────────────────────────────── */
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

function copyEmail() {
  const email = 'Chidumeh@gmail.com';
  if (navigator.clipboard) {
    navigator.clipboard.writeText(email).then(() => showToast('Email copied'), () => showToast(email));
  } else {
    const ta = document.createElement('textarea');
    ta.value = email;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('Email copied');
  }
}

function initContact() {
  $('#copyEmailBtn')?.addEventListener('click', copyEmail);

  const form = $('#contactForm');
  if (!form) return;
  const submitBtn = $('.contact-submit', form);
  const okMsg = $('.form-success', form);
  const errMsg = $('.form-error', form);
  const fields = ['contactName', 'contactEmail', 'contactMessage'].map(id => $('#' + id));
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function check(el) {
    const v = el.value.trim();
    const bad = !v || (el.type === 'email' && !emailOk(v));
    el.toggleAttribute('aria-invalid', bad);
    el.classList.toggle('invalid', bad);
    $('#' + el.id + 'Err').hidden = !bad;
    return !bad;
  }

  fields.forEach(el => el.addEventListener('input', () => { if (el.classList.contains('invalid')) check(el); }));

  // Warn before leaving the page with a message that hasn't been sent.
  window.addEventListener('beforeunload', e => {
    if (fields[2].value.trim()) { e.preventDefault(); e.returnValue = ''; }
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    okMsg.hidden = errMsg.hidden = true;
    const bad = fields.filter(el => !check(el));
    if (bad.length) { bad[0].focus(); return; }

    // Bots fill the hidden field; people never see it. Pretend it worked.
    if ($('#contactHoney').value) { form.reset(); okMsg.hidden = false; return; }

    submitBtn.disabled = true;
    $('.submit-text', form).hidden = true;
    $('.submit-loading', form).hidden = false;
    try {
      const res = await fetch('https://formsubmit.co/ajax/chidumeh@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: fields[0].value.trim(),
          email: fields[1].value.trim(),
          message: fields[2].value.trim(),
          _subject: 'New message from chidu.dev',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === 'false') throw new Error('bad response');
      form.reset();
      okMsg.hidden = false;
    } catch (_) {
      errMsg.hidden = false;
    } finally {
      submitBtn.disabled = false;
      $('.submit-text', form).hidden = false;
      $('.submit-loading', form).hidden = true;
    }
  });
}


/* ─────────────────────────────────────────
   INFINITY-MIRROR BACKGROUND: rounded frames drift slowly outward.

   Cheap on purpose: colors are read from the CSS tokens only when the
   theme changes, it draws at most 30 frames a second (the drift is slow
   enough that it looks the same), the hero's own layer is skipped while
   the hero is off screen, and everything stops when the tab is hidden.
   With reduced motion it paints one still frame.
───────────────────────────────────────── */
function initMirror() {
  const canvas = $('#mirrorBg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const heroCanvas = $('#heroMirror');
  const heroCtx = heroCanvas?.getContext('2d');
  const LAYERS = window.innerWidth < 768 ? 18 : 30;
  const DRIFT = 0.00035;   // per drawn frame (24fps), same speed as before
  const FRAME_MS = 1000 / 24;

  let w = 0, h = 0, tick = 0, last = 0, loop = false, heroVisible = true, vignette = null;
  let colors = { bg: '#000', rgb: [0, 0, 0], dark: false };

  function readColors() {
    const css = getComputedStyle(document.documentElement);
    colors = {
      bg: css.getPropertyValue('--bg').trim(),
      rgb: css.getPropertyValue('--mirror-rgb').split(',').map(Number),
      dark: document.documentElement.getAttribute('data-theme') === 'dark',
    };
    vignette = null;
  }

  function frames(c, cw, ch, alphaScale) {
    const [r, g, b] = colors.rgb;
    for (let i = 0; i < LAYERS; i++) {
      const raw = ((i / LAYERS) - (tick % 1) + 1) % 1;
      const scale = Math.pow(raw, 1.55);
      if (scale < 0.004) continue;
      const fw = Math.max(2, cw * scale), fh = Math.max(2, ch * scale);
      const rad = Math.min(scale * 26, fw / 2, fh / 2);
      const x = (cw - fw) / 2, y = (ch - fh) / 2;
      c.strokeStyle = `rgba(${r},${g},${b},${Math.pow(raw, 0.65) * alphaScale})`;
      c.lineWidth = Math.max(0.3, scale * 1.8);
      c.beginPath();
      c.roundRect ? c.roundRect(x, y, fw, fh, rad) : c.rect(x, y, fw, fh);
      c.stroke();
    }
  }

  const hero = $('#top');
  function paint() {
    // At the top of the page the opaque hero hides this canvas completely.
    const covered = hero && window.scrollY + window.innerHeight <= hero.offsetTop + hero.offsetHeight;
    if (covered) { paintHero(); return; }
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);
    frames(ctx, w, h, colors.dark ? 0.32 : 0.18);
    if (!vignette) {
      const cx = w / 2, cy = h / 2;
      vignette = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(0.4, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, colors.dark ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.28)');
    }
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
    paintHero();
  }

  function paintHero() {
    if (heroCtx && heroVisible) {
      const hw = heroCanvas.clientWidth, hh = heroCanvas.clientHeight;
      heroCtx.clearRect(0, 0, hw, hh);
      frames(heroCtx, hw, hh, colors.dark ? 0.32 : 0.22);
    }
  }

  // Wake up only 24 times a second (a timer, then one animation frame),
  // instead of running requestAnimationFrame at the display's 60-120Hz.
  function loopFrame(t) {
    if (document.hidden || reduceMotion.matches) { loop = false; return; }
    tick += DRIFT * Math.min(3, (t - last) / FRAME_MS || 1);
    last = t;
    paint();
    setTimeout(() => requestAnimationFrame(loopFrame), FRAME_MS);
  }

  function kick() {
    paint();
    if (!loop && !document.hidden && !reduceMotion.matches) { loop = true; last = performance.now(); requestAnimationFrame(loopFrame); }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);   // thin lines look the same; far less to draw
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (heroCanvas) {
      heroCanvas.width = Math.round(heroCanvas.clientWidth * dpr);
      heroCanvas.height = Math.round(heroCanvas.clientHeight * dpr);
      heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    vignette = null;
    paint();
  }

  readColors();
  document.addEventListener('themechange', () => { readColors(); paint(); });
  document.addEventListener('visibilitychange', kick);
  reduceMotion.addEventListener('change', kick);
  watchVisibility(heroCanvas, v => { heroVisible = v; });
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => { if (reduceMotion.matches) paint(); }, { passive: true });
  resize();
  kick();
}


/* ─────────────────────────────────────────
   START
───────────────────────────────────────── */
initTheme();
initNav();
initHero();
initScrollLoop();
initScrollSpy();
initPubToggles();
$$('.star-rating').forEach(el => renderStars(el, parseFloat(el.dataset.score)));
initQuotes();
initSlideshow();
initPhotoGrid();
initSplitTankDots();
initContact();
initMirror();
hydrateProjectDates();
$('#year').textContent = new Date().getFullYear();
// Wait one frame so the layout is final before deciding what's below the fold.
requestAnimationFrame(initReveals);
