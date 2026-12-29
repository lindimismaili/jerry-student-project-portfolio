# Agent Rules - Student Project Portfolio

Use these rules when maintaining this student's artwork and music portfolio. Preserve the browsing and listening experience across desktop and mobile unless the user requests a change.

## Architecture

The portfolio is a static GitHub Pages site. Open [site/index.html](site/index.html) directly to preview it without a build step.

- Keep markup, accessible controls, and reusable templates in [site/index.html](site/index.html), editor markup in [site/editor/index.html](site/editor/index.html), shared variables and fonts in [site/theme.css](site/theme.css), responsive styles in [site/style.css](site/style.css) and [site/editor/editor.css](site/editor/editor.css), and interactions in the corresponding scripts.
- Load [catalog.js](site/catalog.js), [contacts.js](site/contacts.js), [media.js](site/media.js), [page-icons.js](site/page-icons.js), and [pages.js](site/pages.js) before [portfolio.js](site/portfolio.js) or the editor scripts. Share helper logic between both views.
- Keep the profile, pages, and shared media in one JSON object after the exact `const portfolio = ` marker in the catalog. Preserve the preceding newline and avoid inline comments or trailing commas so the editor can compare the saved version before publishing.
- Use paths relative to `site/` so assets work both locally and under the GitHub Pages project path. Keep full-resolution originals in the ignored `originals/` directory and preserve them when preparing web assets.

## Content and Media

Edit the catalog for routine content changes. Keep sample identity details, titles, and descriptions recognizable as placeholders until the user supplies replacements.

- Check public contact details and the selected résumé before publishing. The editor blocks sample emails, but a direct push bypasses that check. Use [contacts.js](site/contacts.js) for phone and social links.
- Use `mediaFilePath()` for new uploads under `site/assets/uploaded/`. Keep formats and folders in [media.js](site/media.js). Preserve core assets and support public HTTPS links.
- Keep [editor publishing](site/editor/github.js) limited to the detected HTTPS GitHub Pages repository. Preserve stale-catalog checks and one non-forced update to `main`. Never persist or log tokens.
- Reference media by stable ID. Keep title, image alt text, and optional description on the media entry. Store order and category on each page. Removing an item from a page must preserve the library entry.

## Layout and Navigation

Keep the dark-only palette, purple gradients, and the circular default [brush and music logo](site/assets/core/icons/other/logo.svg). Resolve the active logo through the catalog's `logo` media ID, and layer the sticky header above the profile panel and the panel above the main content using shadows.

- Preserve catalog page order, generated hash routes, browser history, and the brand link to the catalog's first (landing) page. The default page title is **Welcome**. Header navigation is sticky on desktop and moves into the menu dialog on small screens.
- On desktop, keep the profile and Now Playing controls visible while the main area scrolls. Center the portrait above the name. On phones, place it left of the profile details with the player below both. Keep the divider above the player and the shadow beneath it.
- Keep each page’s About section and divider. Generate Home cards from visible linked pages using their card titles, icons, and optional covers. Keep menu visibility independent.

## Artwork and Playback

Keep gallery navigation and audio playback independent.

- Use four artwork columns on wide screens. Keep the count and viewer navigation in sync with the active filter. Show the full artwork with its details on the right, stacked below on mobile.
- Use native dialogs with translucent blurred backdrops, sharp content, accessible labels, and keyboard controls. Preserve Escape, outside-click dismissal, and arrow-key artwork navigation.
- Share playback state between the playlist and Now Playing. Only one track plays at a time. Keep the info button immediately left of the cover in both places. Opening details or changing sections must leave playback uninterrupted.

## Verification and Publishing

Run the same checks as the [Pages workflow](.github/workflows/pages.yml) from the repository root.

```sh
node --check site/portfolio.js
node --check site/media.js
node --check site/page-icons.js
node --check site/pages.js
node --check site/editor/editor.js
node --check site/editor/github.js
node --test site/tests/catalog.test.mjs site/tests/editor.test.mjs
```

- Update [catalog tests](site/tests/catalog.test.mjs) and [editor tests](site/tests/editor.test.mjs) for relevant behavior changes. Check affected UI on desktop and phone, including navigation, filters, dialogs, playback, and editor preview.
- GitHub Pages uses GitHub Actions. A push to `main` or a manual run on `main` deploys `site/` except for `site/tests/`, including the editor and unassigned uploads. Do not stage, commit, push, or publish without explicit authorization.

## Documentation and Plans

Keep [student setup](docs/SETUP.md) and [portfolio editing](docs/PORTFOLIO.md) current when workflows change. Keep requested plans in `docs/plans/` and link to existing guidance.
