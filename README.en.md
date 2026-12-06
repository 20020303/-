# Xiaofanbao Christmas Tree

An interactive 3D Christmas tree with five personalized photos, a winter portrait background and looping music.

[Live site](https://20020303.github.io/-/) · [中文说明](README.md)

## Run

Node.js 22 or newer is required.

~~~sh
npm ci
npm run dev
~~~

Open http://127.0.0.1:8000 . For a dependency-free source preview, run node scripts/serve.mjs; this source mode uses pinned CDN modules.

## Build and verify

~~~sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
~~~

The dist/ directory contains all runtime dependencies, MediaPipe WASM, a checksum-verified hand model, photos and music. Deploy this directory to static hosting, including a repository subpath. The first build downloads the model from Google and caches it locally. HTTPS or localhost is required for the camera.

## Controls

Drag to orbit, scroll or pinch to zoom. The scene buttons work on phones without a camera. T gathers the tree, S scatters particles, F focuses a random photo, R resets the view, H hides controls and D toggles gesture debugging. Help opens a keyboard-accessible dialog; Escape closes it.

Enable gestures explicitly: fist gathers, open palm scatters and pinch focuses. The same button then stops tracking and releases camera resources. Permission denial and model failures leave the normal scene controls usable. Music attempts autoplay, retries on user interaction and can be paused or resumed. Save exports a PNG with a personalized blessing and a filename containing the local generation time.

## Customization

Default photos are listed in images/manifest.json. Replace images/background.jpg for the backdrop and assets/background-music.mp3 for music. Files added using the page stay on the device and disappear on refresh. New image files are ignored by Git until explicitly added. Defaults already included in this public demo are publicly accessible.

Visual settings and gesture thresholds live in js/config.js. URL options include ?quality=high|medium|low and ?demo=1.

## Deployment

.github/workflows/project.yml runs checks, unit tests and browser tests, then publishes dist/ to Pages after a main branch push. Pages uses GitHub Actions as its source. If account policy blocks the workflow from changing that setting, select Settings → Pages → Source → GitHub Actions and rerun the workflow.

The old nested project URL redirects to the main page, preserving query parameters. Historical root-level image copies and nested source files are retained as backups and excluded from the build. Cloudflare Quick Tunnel URLs are temporary previews; use the live Pages address for sharing.

## Credits

Adapted from [Timo8848/gesture-Christmas_tree-3d_with_photo](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo). Original MIT license retained in LICENSE. See THIRD_PARTY_NOTICES.md for bundled dependencies. Personal photos and music retain their respective rights.
