# LiftDuels legal pages

Privacy Policy, Terms of Use and account deletion page of the LiftDuels app (English and Serbian), served by GitHub Pages:

- https://kostadokosic.github.io/liftduel-legal/privacy.html (`sr/privacy.html`)
- https://kostadokosic.github.io/liftduel-legal/terms.html (`sr/terms.html`)
- https://kostadokosic.github.io/liftduel-legal/delete-account.html (`sr/delete-account.html`)

When the texts change in a way users must agree to again, bump `LEGAL_VERSION` in the app (`src/lib/legal.ts`).

## Invite links (LDK-91, LDK-92)

- `invite/index.html`: landing page for friend invite links, `https://liftduels.app/invite/?u=<username>`. It opens `gymduels://invite/<username>` or sends the visitor to the store; no tracking, no external requests. `invite.html` redirects to it (older links).
- `.well-known/apple-app-site-association`: iOS universal links for `/invite`. `.nojekyll` is needed so GitHub Pages serves `.well-known`.
- `.well-known/assetlinks.json`: Android App Links for `https://liftduels.app/invite` with two SHA-256 fingerprints, the Play app signing key and the upload key (Play Console, App signing). Add the new fingerprint if the signing key is ever changed.
- The app side is documented in the app repo (`docs/invites.md`).

## Marketing site (LDK-94)

`liftduels.app` is a static marketing site: landing page (`/`, `/sr/`) and a presentation for gyms (`/gyms/`, `/sr/gyms/`).

- Edit the texts in `site/copy.en.json` and `site/copy.sr.json`, which screen goes where in `site/images.json`, alt texts in `site/alts.json`, structured data in `site/jsonld.json`.
- Run `node scripts/build-site.mjs` (no dependencies): it writes `index.html`, `sr/index.html`, `gyms/index.html`, `sr/gyms/index.html`, `sitemap.xml`, `robots.txt` and `llms.txt`. Commit the generated files: GitHub Pages serves the branch as is. Do not edit the generated HTML by hand.
- Style: `css/site.css` (one file), `js/site.js` (reveal on scroll, nothing else), font `fonts/archivo-var.woff2`. No cookies, no trackers, no third party requests.
- Images in `assets/` are made from the app screens by `scripts/site-assets.mjs` in the app repo (status bar cropped, personal data checked); `assets/img-index.json` lists their sizes. Only claim in the copy what the app does today; unbuilt features are labelled "In development".
- Everything in this repo is public: keep private notes out of it.

## Demo video (optional)

The landing page has a slot for a demo video. With no files in `assets/video/` nothing about video is shown. Add files and run `node scripts/build-site.mjs`:

- `assets/video/hero-loop.mp4` (and `hero-loop.webm`): a silent loop of 6 to 12 seconds, vertical like a phone screen (540x1170), under about 1.5 MB. It plays in the hero phone while it is on screen, and never with reduced motion (the screenshot stays as the poster).
- `assets/video/hero.mp4` (and `hero.webm`): the full demo. A "Watch the demo" button next to the store badges opens it in a dialog with controls and sound. `assets/video/hero.sr.mp4` is used instead on the Serbian page when it exists. Optional captions: `assets/video/hero.en.vtt`, `assets/video/hero.sr.vtt`.

Videos are served from this site, never from a third-party player, so the site keeps its no cookies, no trackers promise.

## Interactive duel demo (hero)

`js/duel-demo.js` draws a small duel on two phones in the landing page hero (markup comes from `demoMarkup()` in `scripts/build-site.mjs`, styles are the `d-*` and `demo__*` rules in `css/site.css`, texts are `UI.<lang>.demo`). It plays by itself and a tap on a phone takes that side over. It copies the look of the app's duel screen (`src/components/duel-exercise-card.tsx`, `duel-scoreboard.tsx`) and the scoring of `src/lib/duel-scoring.ts` (2% volume band, then Epley 1RM with reps in reserve). The names and numbers are examples. When the duel card or the scoring changes in the app, update the demo to match. Without JavaScript the page shows a static screenshot instead.
