# UI kit (`public/ui/`)

Look-and-feel and behaviour meant to be reusable across Mr. Chartist projects. Component table and CSS section index: `README.md`.

**This area is open for experimentation.** Motion, transitions, micro-interactions, new components and visual refreshes change fast; try things, keep what works, and don't wait for permission or a rule change. Checks worth doing, not blockers:
- **Portability is the goal.** Prefer `data-*` attributes and CSS tokens over product wording or page ids. If a piece needs product logic, put it in `public/app/` and say why in the commit; that's fine.
- **Tokens first.** New colours, radii, motion curves go in `mc.css` §1 so themes (dark default, `html[data-theme=light]`) and high-contrast stay consistent.
- **Accessibility.** Honour `prefers-reduced-motion` / `prefers-reduced-transparency`; keep focus styles. Motion should degrade, not disappear into a broken layout.
- **Phones.** Check ~390px wide (modal cards sit above the bottom dock; keep them opaque).
- **Paths.** `/ui/css/mc.css`, `/ui/js/mc-*.js`. When you add/move a file update `public/sw.js` (bump `CACHE_NAME`), the `<script>/<link>` tags and `scripts/checks/verify_terminal_ui.js`; bump the `?v=` query on a changed asset.
- **Extraction backlog** is in `README.md`.
- **Caching.** The server revalidates `.css`/`.js` on every load (ETag/304), so a redesign shows up on the next reload. Still bump the `?v=` on a changed asset: it is what rescues browsers holding an older cached copy.
- **Finish: solid and crisp (owner's choice, Dec 2026: "clean, nothing foggy").** Every surface is an opaque token: no `backdrop-filter`, translucent cards, gradient sheens, coloured glows or text shadows. Dark = navy `#080D1A` page with `#101828` cards; light = white cards on pale blue `#EEF2F9`. Depth comes from the `--l1`…`--l4` steps and a 1px `--os-hairline`. **Colour (owner: "not only black"):** `--accent-fill` + `--on-accent` for active tabs and main buttons, `--mc-accent` for accent text and focus rings; `--hue-*` tints section chips and nav icons (a component sets `--hue`); `--fii` blue and `--dii` gold identify the two groups everywhere. Green and red mean buying and selling only, never decoration. New surfaces use `--glass-fill` (the old name, now opaque).
- **Canvas charts** read tokens through `themeColor()` in the app layer and are redrawn when the theme or palette changes.
