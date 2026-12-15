# chidu.dev

The personal website of Chidubem Umeh: physicist, builder of [Split Tank](https://splittank.com), and Nigerian-American heading into AI research.

The site is plain HTML, CSS and JavaScript, with no framework and no build step. It was built entirely through conversation with [Claude Code](https://claude.ai/code), Anthropic's AI coding agent; no code was written by hand.

## What's on it

- **Hero:** a runway photo cut out in front of a giant name, an animated infinity-mirror background, a rotating nickname typewriter, and a quote that is one line to change (`HERO_QUOTE` in `script.js`).
- **Three chapters:** Me (about, highlights, where I'm going), Work (physics research and publications, AI, Split Tank, projects, certificates and volunteering) and Play (sports, anime, comedians, photos, travel, books, quotes).
- **Igbo section headings,** each with an English gloss.
- **Photos:** a gallery with a photo viewer, a travel slideshow, and a separate [modeling portfolio](https://chidu.dev/modeling/).
- **Quotes:** a featured quote that types itself out, plus the full list.
- **Contact:** a form sent through FormSubmit, and a copy-email button.
- **Light and dark themes:** light from 6am to 6pm and dark otherwise, with a toggle that remembers the visitor's choice.

## Quality notes

- **Images:** every photo has 640px and 1280px copies, and `srcset` picks the right one. The photo viewer opens the full-size file.
- **Fonts:** Bricolage Grotesque and Newsreader are self-hosted in `fonts/` (SIL Open Font License), including the subsets with Igbo's dot-below vowels.
- **Accessibility:**
  - The photo viewer is a proper dialog with focus handling.
  - The slideshow and quotes can be paused, and the slideshow dots are buttons.
  - Hover effects only apply with a mouse.
  - Reduced motion removes movement but keeps fades.
- **Performance:** all scroll effects share one animation frame. The background animation runs at 30fps and stops when it can't be seen.
- **Security:** a strict Content Security Policy in `_headers`, with no inline event handlers.

## Files

```text
index.html            Homepage
styles.css            All styles: fonts, color tokens, components, breakpoints
script.js             Homepage behaviour, one init function per feature
lightbox.js           Photo viewer shared by both pages
modeling/             Modeling portfolio (gallery data lives in modeling.js)
404.html              Not-found page
fonts/                Self-hosted woff2 files
images/               Photos and their 640/1280 copies, icons, share cards
_headers              Security headers for Cloudflare
.assetsignore         Files in the repo that are never served
```

## Editing

- **Projects:** edit the cards in the Projects section of `index.html`. The dates update themselves from GitHub.
- **Quotes:** add a `<li>` to `#quoteList` in `index.html`; the typewriter reads from that list.
- **Portfolio photos:** edit the `GALLERY` array in `modeling/modeling.js`.
- **Colors:** change the tokens at the top of `styles.css`, in `:root` (light) and `[data-theme="dark"]`.

## Hosting

Pushing to `main` on GitHub deploys to chidu.dev through Cloudflare. The domain is registered with Namecheap.
