# After the Uniform — React source

Source for https://just1letter.com/veterans/ (guide) and /veterans/quest/ (Quest). Not served: Cloudflare Pages serves `studio/`.

- `npm ci && npm run build` bundles React into `studio/veterans/app/` and prerenders every route to static HTML
  (`studio/veterans/*.html`, `studio/veterans/quest/*.html`). Commit the build output.
- Data stays in `studio/veterans/data.js`, `studio/veterans/quest/data.js` and `studio/veterans/quest/js/journey-model.js`.
  They load as classic scripts before the bundle; the bundle reads their globals. Edit figures there only.
- `src/content/**` is generated once by `scripts/extract.mjs` from the pre-React markup so every word, number, link and
  reviewed date carried over verbatim. Interactive regions are hook points (`h(key)` props, `s(key)` slots) filled by
  the page controllers in `src/pages/`.
- No CDNs, no network calls, no inline scripts or styles (CSP `script-src 'self'; style-src 'self'; connect-src 'none'`).
  Micro-interactions live in `src/lib/motion.jsx` and `src/styles/motion.css` and honor `prefers-reduced-motion`.
- Do not run tools/build.py.
