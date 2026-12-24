# VizHub Runtime Demo App

This is a Vite demo app that imports the VizHub Runtime and exposes it for Puppeteer to use for testing. It serves as a test harness for end-to-end testing of the VizHub Runtime in a real browser environment.

## Deep linking to an example

Select a specific example on load with the `example` query parameter:

```
http://localhost:3001/?example=d3DemoV4
```

The value is the stable fixture id (matching the fixture filename, e.g. `helloWorldDemoV1`, `reactDemoV4TypeScript`). The matching example is run automatically and its button is marked active. An unknown id is ignored with a console warning.

Clicking a button pushes the selection into the URL via `history.pushState`, so selections are shareable and back/forward navigable; navigating history re-runs the selected example.

## Audio Showcase Demo (v2)

Open `http://localhost:3001/?example=audioShowcaseDemo` or choose the
button directly after Image Showcase. The V2 fixture uses a classic
`bundle.js` entry and an ordinary `<audio controls>` element. Press Play
to hear a quiet two-second reference tone. Pause, resume, or replay using
the native audio controls; the status line follows playback.

The WAV is checked into `public/audio-showcase/` and served from the
same demo app, not synthesized in the browser. This is a local-file
playback example, not an upload, private asset proxy, or storage demo.

## Capturing screenshots for every example

`npm run capture-examples` opens every fixture in a real browser,
screenshots it, and reports any console errors/warnings, uncaught page
errors, failed requests, or broken images. It exits non-zero when a real
problem is found, so it can be used as a repeatable investigation or a
CI check.

```bash
# From the repository root:
npm run capture-examples                 # headed, so you can watch
npm run capture-examples -- --headless   # headless
npm run capture-examples -- --example d3DemoV4
```

It reuses a running demo server, or starts `demo-app` itself if none is
running. Screenshots and a `report.json` are written to
`demo-app/screenshots/` (gitignored). Add `--fail-on-warnings` to also
fail on console warnings. The script needs Python 3 and the Playwright
package (`python3 -m pip install playwright`); it drives system Chrome by
default (use `--channel ""` for bundled Chromium).

## How the Testing Works

### Overview

The current testing approach injects HTML directly into a Puppeteer page, but the ideal approach is to use this demo app as a proper test environment. Here's how the testing should work:

1. The demo app gets served locally with `npm run dev`
2. The test script uses `puppeteer` to open a browser and navigate to the demo app
3. The demo app exposes the VizHub Runtime to the global scope
4. The test script can then use the VizHub Runtime to run tests based on fixtures
5. This allows full end-to-end testing of the VizHub Runtime in a real browser environment

### Benefits of This Approach

- Tests the runtime in a real browser environment with proper module loading
- Tests the Web Worker that does the build in its actual context
- Tests the iframe that runs the built code
- Provides a more realistic testing environment than injecting HTML
- Allows for testing hot reloading and other dynamic behaviors

## Running Tests

To run the tests:

1. Start the demo app: `cd demo-app && npm run dev`
2. In another terminal, run the tests: `npm test`

This approach ensures that the VizHub Runtime is tested in a realistic environment, with all its components (Web Worker, iframe, etc.) functioning as they would in production.
