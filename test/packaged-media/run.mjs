import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";
import { build, preview } from "vite";

// This gate consumes dist/worker.js via the package export, then bundles
// it exactly as a browser host would. No Vitest dependency or worker mocks.
const raster = !process.argv.includes("--legacy");
const root = fileURLToPath(new URL("./", import.meta.url));
const outDir = await mkdtemp(
  join(tmpdir(), "runtime-browser-"),
);
const audio = process.env.RUNTIME_TEST_OGG,
  video = process.env.RUNTIME_TEST_MP4;
assert(
  audio && video,
  "Set RUNTIME_TEST_OGG and RUNTIME_TEST_MP4 to short, authorized audio and video fixtures",
);
const clips = {
  audio: (await readFile(audio)).toString("base64"),
  video: (await readFile(video)).toString("base64"),
};
const opts = {
  root,
  configFile: false,
  logLevel: "warn",
  build: { outDir },
  worker: { format: "es" },
};
let browser, server;
try {
  await build(opts);
  server = await preview({
    ...opts,
    preview: { host: "127.0.0.1", port: 0 },
  });
  browser = await puppeteer.launch({
    headless: true,
    args: [
      "--autoplay-policy=no-user-gesture-required",
      ...(process.env.CHROME_NO_SANDBOX === "1"
        ? ["--no-sandbox"]
        : []),
    ],
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("fixture:", e));
  const rawAssetGets = [];
  page.on("request", (req) => {
    if (
      /^https?:/.test(req.url()) &&
      /^\/assets\/v[1-4]\//.test(
        new URL(req.url()).pathname,
      )
    )
      rawAssetGets.push(req.url());
  });
  await page.goto(
    "http://127.0.0.1:" + server.httpServer.address().port,
  );
  await page.waitForFunction(() => window.fixture);
  const run = (v, g, on) =>
    page.evaluate(
      async ([v, g, on, clips]) =>
        window.fixture.run(v, g, on, clips),
      [v, g, on, clips],
    );
  for (const v of ["v1", "v2", "v3", "v4"]) {
    const p = "/assets/" + v + "/",
      rel = p.slice(1);
    rawAssetGets.length = 0;
    const receipt = await run(v, v, true);
    assert.equal(receipt.proxy, true);
    assert.equal(
      receipt.raster,
      raster ? true : undefined,
      "actual compiler receipt for " + v,
    );
    const frame = page
      .frames()
      .find((f) => f.parentFrame() === page.mainFrame());
    await frame.waitForFunction(
      (v) => document.body.dataset.version === v,
      {},
      v,
    );
    const pixel = async (id) =>
      frame.evaluate(async (id) => {
        const img = document.getElementById(id);
        await img.decode();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return Array.from(
          ctx.getImageData(0, 0, 1, 1).data,
        );
      }, id);
    assert.deepEqual(
      await pixel("inline"),
      [0, 255, 0, 255],
      v + " inline file",
    );
    assert.equal(
      await frame.evaluate(async () =>
        (await fetch("/data/rows.csv")).text(),
      ),
      "n\n42",
    );
    // Audio direct src and a <video><source> exercise native decoding and playback.
    for (const kind of ["audio", "video"]) {
      const result = await frame.evaluate(
        async ({ kind, p }) => {
          const media = document.createElement(kind);
          media.muted = true;
          document.body.append(media);
          const playing = new Promise((resolve, reject) => {
            const timer = setTimeout(
              () =>
                reject(
                  Error("media never played: " + kind),
                ),
              8000,
            );
            media.addEventListener(
              "playing",
              () => {
                clearTimeout(timer);
                resolve(media.currentSrc);
              },
              { once: true },
            );
          });
          if (kind === "audio") media.src = p + "clip.ogg";
          else {
            const source = document.createElement("source");
            media.append(source);
            source.src = p + "clip.mp4";
          }
          // Wait for the asynchronous host response before asking the native
          // decoder to play a nested <source>.
          await new Promise((resolve, reject) => {
            const timer = setTimeout(
              () => reject(Error("no metadata: " + kind)),
              8000,
            );
            const done = () => {
              clearTimeout(timer);
              resolve();
            };
            media.readyState >= 1
              ? done()
              : media.addEventListener(
                  "loadedmetadata",
                  done,
                  { once: true },
                );
          });
          await media.play();
          const url = await playing;
          media.pause();
          return url;
        },
        { kind, p },
      );
      assert.match(result, /^blob:/);
    }
    if (raster) {
      // V3 has a generated document, so its source enters through JS, not user HTML.
      if (v !== "v3")
        assert.deepEqual(
          await pixel("literal"),
          [255, 0, 0, 255],
        );
      await frame.evaluate((rel) => {
        const img = new Image();
        img.id = "dynamic";
        document.body.append(img);
        img.src = "./" + rel + "b.png";
      }, rel);
      await frame.waitForFunction(
        () =>
          document.querySelector("#dynamic")
            .naturalWidth === 2,
      );
      assert.deepEqual(
        await pixel("dynamic"),
        [0, 255, 0, 255],
      );
      assert.equal(
        await frame.evaluate(
          (p) =>
            new Promise((resolve, reject) => {
              const img = new Image();
              const timer = setTimeout(
                () => reject(Error("no wrong-MIME error")),
                5000,
              );
              img.onerror = () => {
                clearTimeout(timer);
                resolve(
                  img.naturalWidth === 0 &&
                    !img.src.startsWith("blob:"),
                );
              };
              img.src = p + "bad.png";
            }),
          p,
        ),
        true,
      );
      // Replace a pending source, and remove another before the host answers.
      await frame.evaluate((p) => {
        window.addEventListener("message", (e) => {
          if (
            e.source === parent &&
            e.data === "fixture-fence"
          )
            window.fixtureFenced = true;
        });
        for (const id of ["replace", "cancel"]) {
          const img = new Image();
          img.id = id;
          document.body.append(img);
          img.src = p + "slow.png";
        }
      }, p);
      await page.waitForFunction(
        (p) =>
          window.fixture
            .requestLog()
            .filter((x) => x === p + "slow.png").length ===
          2,
        {},
        p,
      );
      await frame.evaluate((rel) => {
        document
          .querySelector("#replace")
          .setAttribute("src", rel + "b.png");
        document
          .querySelector("#cancel")
          .removeAttribute("src");
      }, rel);
      await frame.waitForFunction(
        () =>
          document.querySelector("#replace")
            .naturalWidth === 2,
      );
      await page.evaluate(() => window.fixture.flush());
      // Message posted after both delayed replies forms an ordered delivery fence.
      await page.evaluate(() =>
        document
          .querySelector("iframe")
          .contentWindow.postMessage("fixture-fence", "*"),
      );
      await frame.waitForFunction(
        () => window.fixtureFenced === true,
      );
      assert.deepEqual(
        await pixel("replace"),
        [0, 255, 0, 255],
      );
      assert.equal(
        await frame.evaluate(() =>
          document
            .querySelector("#cancel")
            .getAttribute("src"),
        ),
        null,
      );
    }
    if (raster)
      assert.deepEqual(
        rawAssetGets,
        [],
        v + " authorized media hit the network directly",
      );
    const none = await run(v, v, false);
    assert.equal(none.proxy, undefined);
    assert.equal(none.raster, undefined);
    assert.deepEqual(
      await page.evaluate(() =>
        window.fixture.requestLog(),
      ),
      [],
      v + " route leakage",
    );
    console.log(
      v +
        ": actual worker + opaque iframe (" +
        (raster ? "raster" : "legacy") +
        ") OK",
    );
  }
} finally {
  await browser?.close();
  if (server)
    await new Promise((resolve) =>
      server.httpServer.close(resolve),
    );
  await rm(outDir, { recursive: true, force: true });
}
