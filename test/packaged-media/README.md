# Verify the browser worker before adopting a raster-enabled release

This is a local consumer of the public `@vizhub/runtime/worker` export. Vite bundles the built export (including its actual installed Magic Sandbox), Chromium sends real `buildRequest` messages, then loads each response's HTML into an `allow-scripts` iframe without `allow-same-origin`. The host supplies disposable, exact virtual paths and postMessage responses, not network URLs or customer data.

Use a short authorized Ogg sound effect and H.264 MP4 fixture; neither file is committed. Install Chromium via Puppeteer or set `PUPPETEER_EXECUTABLE_PATH`. On a disposable CI host that cannot launch Chrome with its OS sandbox, `CHROME_NO_SANDBOX=1` is available; this does not remove the iframe sandbox.

```sh
npm ci
export RUNTIME_TEST_OGG=/path/to/test-sound.ogg
export RUNTIME_TEST_MP4=/path/to/test-video.mp4
npm run test:packaged-media -- --legacy   # today's published Magic Sandbox 3.1.0
# After installing the verified raster-capable minor instead:
npm run test:packaged-media
```

Every V1–V4 case checks the actual worker receipt, an inline PNG loaded from a filename, a text dataset, native audio and a nested video source playing, and a second build with no retained routes. Raster mode additionally checks literal HTML image paths (V1/V2/V4), dynamic images (including V3's generated template), decoded red/green pixels, both URL spellings, incorrect MIME, late responses after replacement or cancellation, and repeated builds with different paths. No marker alone constitutes acceptance.

**Release gate:** do not merge as dependency adoption or advertise raster support in Studio until the actual Magic Sandbox minor is published. Install the verified version, commit its manifest range and package-manager-generated lockfile together, run `npm ci`, `npm ls magic-sandbox @rollup/browser`, the positive matrix, and `npm pack --dry-run`. Record the exact versions and checks in the PR. Publishing Runtime and pinning the resulting Runtime version in Studio are separate steps.
