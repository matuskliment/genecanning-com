# genecanning.com

Static rebuild of [genecanning.com](https://www.genecanning.com) with the Gallery & Trail design. Built with [Eleventy](https://www.11ty.dev/), hosted on Netlify, contact form via Netlify Forms. Content is edited with [Pages CMS](https://pagescms.org/).

## Quick start

```bash
npm install
npm run build
npm start         # local preview at http://localhost:8080
npm run qa        # confirm every mirror URL exists in _site
```

Optional legacy mirror re-parse:

```bash
npm run extract   # writes into src/_data (legacy); then npm run migrate:cms
npm run migrate:cms
```

Mirror path used by the extract script: `/Users/matuskliment/www.genecanning.com`

## Pages CMS

1. Open the GitHub repo in [app.pagescms.org](https://app.pagescms.org) (GitHub App already connected).
2. Configuration lives in [`.pages.yml`](.pages.yml) at the repo root.
3. Invite Gene (or anyone else) from Pages CMS — they edit forms; saves commit to GitHub; Netlify rebuilds.

### Editor workflow

The left panel has three sections. **Manage Paintings & Prints** is for day-to-day work on art. **Manage Blog & Events** holds posts and events. **Manage Other Pages** holds the rest, still named like the website menu.

| Task | Where in CMS |
| --- | --- |
| Add a painting | **Manage Paintings & Prints** → Original Paintings → African Wildlife, North American Wildlife, or Various Paintings |
| Add a Tom Thomson painting | **Manage Paintings & Prints** → Tom Thomson Paintings → Spring, Summer, Fall, Winter, or Studio paintings |
| Add a print | **Manage Paintings & Prints** → Prints |
| Change the order of a group | **Manage Paintings & Prints** → that group → **Order**. Drag the list. The top row appears first on the website. A new work shows up at the end of Order after a refresh. |
| Remove a painting or print | Delete it from that group's list. The Order page does not delete works. |
| Blog posts and events | **Manage Blog & Events** → Blog or Events |
| Hide a work | **Manage Paintings & Prints**, then the gallery → Status → **Archived** |
| Edit the homepage | **Manage Other Pages** → Homepage — Welcome letter or Highlights |
| Trail photos | **Manage Other Pages** → Tom Thomson Project → Photos from the Trail |
| Edit About Gene, Teaching, Contact, or PBS Series | **Manage Other Pages**, then the item with that name |
| Rename a gallery | **Manage Other Pages** → Names and covers inside Paintings or Tom Thomson Project |
| Choose a cover painting | **Manage Paintings & Prints** → Original Paintings or Tom Thomson Paintings → open the painting → Cover. Checking this replaces the current cover. Wait a few seconds, then refresh once. The previous Yes will clear and that row will be empty. |

For a new painting you only need: **Photo + Title + Status** (price, medium, and size are optional). Open the gallery it belongs to, then add it there. URLs and technical ids are filled by the build.

A whole new gallery page still needs a code change — ask Mat.

Image fields are stored as `/img-source/filename.jpeg` so Pages CMS can preview them. If previews break after a bulk import, run `npm run normalize:images`.

## Connect to Netlify

1. Create a new Netlify site from this GitHub repo.
2. Build command: `npm run build` · Publish directory: `_site` (already in `netlify.toml`).
3. Domain: set **www.genecanning.com** as primary; redirect apex → www; enable HTTPS.
4. **Forms:** Site settings → Forms → Form notifications → email to `genecanning@hotmail.com`.
5. Submit a test message from `/contact-gene.html` and a painting enquiry; check Inbox **and Junk**.
6. After DNS cutover, submit `/sitemap.xml` in Google Search Console.

### Redirects

`public/_redirects` ships `/GeneCanning/* → /` (301) for the old iWeb URLs.

## Content layout

- Works: `src/content/artworks/{series}/{slug}.json`
- Photos: `src/content/photos/{series}/{slug}.json`
- Sections: `src/content/galleries/{series}.json`
- Narrative pages: `src/content/pages/{key}.json`
- Homepage / Thomson hub / site images: `src/_data/homepage.json`, `thomsonHub.json`, `siteImages.json`
- Source images (CMS uploads): `img-source/` (required on Netlify)
- Loaders: `src/_data/artworks.js`, `galleries.js`, `photos.js`, `pages.js`, `navSections.js`
- Auto-generated: `src/_data/palettes.json` (do not edit in CMS)

Markdown under `src/content/*.md` are legacy snapshots and are ignored by Eleventy.

## Motion kit

`src/assets/gc-motion.css` and `src/assets/js/` come from the Oct 28 gc-kit (gallery filters, linen mats, pencil underlines, palette dabs). Compare markup to `.tmp-kit/examples/` locally. Run `npm run palettes` before build (also hooked into `npm run build`) to sample painting colours into `src/_data/palettes.json`.

Homepage hero photo: `siteImages.homeHero` (Gene painting in winter, fixed).

## Notes for Mat

- Keep wording verbatim unless Gene approves changes.
- Signature in the header is a placeholder SVG until a scan arrives.
- Trail map, audio clips, and hi-res originals are Phase 2 / swap-in later.
- Typos in source captions and paths are preserved on purpose.
