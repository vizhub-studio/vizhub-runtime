import type { VizHubRuntimeFixture } from "./types";

// The demo host serves this actual WAV alongside the app, including when
// the app is mounted under a subpath. srcdoc inherits its parent's base URL.
export const audioShowcaseDemo: VizHubRuntimeFixture = {
  id: "audioShowcaseDemo",
  label: "Audio Showcase Demo (v2)",
  status: "working",
  files: {
    "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Audio file showcase</title>
  <style>
    :root { color-scheme: light dark; font: 1rem/1.5 system-ui, sans-serif; }
    body { margin: 0; padding: clamp(1rem, 6vw, 3rem); }
    main { max-width: 32rem; margin: auto; }
    h1 { margin: .25rem 0; font-size: clamp(1.6rem, 6vw, 2.2rem); }
    audio { width: 100%; margin-top: .5rem; }
    output { display: block; min-height: 1.5em; margin-top: .5rem; }
    small { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <main>
    <small>RUNTIME V2 · AUDIO FILE</small>
    <h1>Play a reference tone</h1>
    <p>A quiet, two-second 1 kHz sine tone. Press Play to hear the file.</p>
    <audio controls preload="metadata" aria-label="Reference tone"
           src="./audio-showcase/reference-tone.wav"></audio>
    <output id="status" role="status">Ready to play</output>
    <small>reference-tone.wav · mono PCM · 8 kHz</small>
  </main>
  <script src="bundle.js"></script>
</body>
</html>`,
    "index.js": `const player = document.querySelector("audio");
const status = document.querySelector("#status");
const update = () => {
  status.textContent = player.error ? "Could not load the audio file"
    : player.ended ? "Finished"
    : !player.paused ? "Playing"
    : player.currentTime > 0 ? "Paused"
    : "Ready to play";
};
["playing", "pause", "ended", "error"].forEach(event => player.addEventListener(event, update));
update();`,
  },
};
