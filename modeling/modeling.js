/* ─────────────────────────────────────────
   MODELING PORTFOLIO GALLERY DATA

   Swap in new photos by editing this array only, the grid markup,
   captions, and lightbox below are all generated from it.

   The first 4 entries are placeholders still borrowed from chidu.dev's
   "Pictures Through The Years" section. The rest, in images/modeling-portfolio/,
   are dedicated shots added 2026-08-26, plus four more added 2026-12-14.
───────────────────────────────────────── */
const GALLERY = [
  { src: '../images/modeling/modeling-1.webp', w: 1153, alt: 'Traditional attire on stage', caption: 'Traditional attire, stage', position: 'center 22%' },
  { src: '../images/modeling-portfolio/beads-crochet-hat.webp', w: 1201, alt: 'Chidubem in a red crochet hat and a red and white bead necklace', caption: 'Beads and crochet, studio', position: 'center 20%' },
  { src: '../images/modeling-portfolio/fan-aka-ekpuchi-onwa.webp', w: 1083, alt: 'Chidubem from behind in a red patterned wrapper, holding a hand fan that reads Aka Ekpuchi Onwa', caption: 'Aka ekpuchi onwa, studio', position: 'center 30%' },
  { src: '../images/modeling-portfolio/times-square-night.webp', w: 1200, alt: 'Chidubem laughing in a black costume in Times Square at night', caption: 'Times Square, night', position: 'center 45%' },
  { src: '../images/modeling-portfolio/adirondack-laugh.webp', w: 1200, alt: 'Chidubem laughing in a brown sweater and cap on a white Adirondack chair', caption: 'Off duty', position: 'center 30%' },
  { src: '../images/modeling/Magazine%20cover%201%20-557.webp', w: 1067, alt: 'Magazine cover', caption: 'Magazine cover' },
  { src: '../images/modeling/modeling-7.webp', w: 2400, alt: 'Chidubem smiling in a white shirt, cap and chains against a lavender backdrop', caption: 'Studio, lavender', position: 'center 35%' },
  { src: '../images/modeling-portfolio/bts-portrait.webp', w: 1600, alt: 'Behind the scenes, portrait', caption: 'Behind the scenes', zoom: 0.92, position: 'center 55%' },
  { src: '../images/modeling-portfolio/stairwell-editorial.webp', w: 3072, alt: 'Editorial, stairwell', caption: 'Editorial, stairwell', position: 'center 15%' },
  { src: '../images/modeling-portfolio/runway-guard-buoy.webp', w: 1600, alt: 'Runway show, lifeguard rescue buoy', caption: 'Runway, editorial' },
  { src: '../images/modeling-portfolio/rewrite-romance-portrait.webp', w: 1600, alt: 'Rewrite Romance editorial, rose petal mask', caption: 'Rewrite Romance, editorial' },
  { src: '../images/modeling-portfolio/red-green-portrait.webp', w: 1080, alt: 'Studio portrait, red and green lighting', caption: 'Studio, editorial' },
];

// Editorial rhythm: alternating wide (8-col) / narrow (4-col) tiles on a
// 12-col grid; pairs sum to 12 so rows stay flush. One column on phones.
const SPAN_PATTERN = ['wide', 'narrow', 'narrow', 'wide', 'wide', 'narrow', 'narrow', 'wide'];

// The 640px and 1280px copies sit next to each original (made for the
// quality pass); only the ones smaller than the original exist.
function srcsetFor(photo) {
  const base = photo.src.replace(/\.webp$/, '');
  const sizes = [640, 1280].filter(w => photo.w > w * 1.15);
  return [...sizes.map(w => `${base}-${w}.webp ${w}w`), `${photo.src} ${photo.w}w`].join(', ');
}

const grid = document.getElementById('galleryGrid');
GALLERY.forEach((photo, i) => {
  const item = document.createElement('div');
  const isTrailingOrphan = i === GALLERY.length - 1 && GALLERY.length % 2 === 1;
  const span = isTrailingOrphan ? 'full' : SPAN_PATTERN[i % SPAN_PATTERN.length];
  item.className = 'gallery-item reveal ' + span;
  const num = String(i + 1).padStart(2, '0');
  const style = [photo.position && `object-position: ${photo.position}`, photo.zoom && `--zoom: ${photo.zoom}`].filter(Boolean).join('; ');
  const sizes = span === 'wide' ? '(max-width: 720px) 100vw, 67vw' : span === 'full' ? '100vw' : '(max-width: 720px) 100vw, 34vw';
  item.innerHTML = `
    <figure class="gallery-figure">
      <button type="button" class="gallery-photo-wrap" data-index="${i}" aria-label="Open photo ${i + 1}: ${photo.alt}">
        <span class="gallery-index" aria-hidden="true">${num}</span>
        <img src="${photo.src.replace(/\.webp$/, '-640.webp')}" srcset="${srcsetFor(photo)}" sizes="${sizes}"
             alt="${photo.alt}" loading="lazy" decoding="async"${style ? ` style="${style};"` : ''} />
      </button>
      ${photo.caption ? `<figcaption class="gallery-caption">${photo.caption}</figcaption>` : ''}
    </figure>`;
  grid.appendChild(item);
});

/* Reveal tiles as they scroll in. */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in-view');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* Photo viewer (shared lightbox.js). */
const viewerItems = GALLERY.map(p => ({ src: p.src, alt: p.alt, caption: p.caption }));
grid.addEventListener('click', e => {
  const btn = e.target.closest('.gallery-photo-wrap');
  if (btn) window.Lightbox?.open(viewerItems, Number(btn.dataset.index), btn);
});

/* Theme toggle, same behaviour and saved choice as the homepage. */
(function initTheme() {
  const KEY = 'themeOverride';
  const btn = document.getElementById('themeBtn');
  const auto = () => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 'light' : 'dark'; };
  const saved = localStorage.getItem(KEY);
  let override = saved === 'light' || saved === 'dark';
  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', bg));
  }
  apply(override ? saved : auto());
  btn.addEventListener('click', () => {
    override = true;
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    localStorage.setItem(KEY, next);
    apply(next);
  });
  setInterval(() => { if (!override) apply(auto()); }, 60_000);
})();

document.getElementById('year').textContent = new Date().getFullYear();
