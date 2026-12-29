import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import puppeteer from "puppeteer";
import { rollup } from "rollup";
import { expect, it } from "vitest";
import { build } from "../../src/build";
import { fixtures } from "../src/fixtures";
import { audioShowcaseDemo } from "../src/fixtures/audioShowcaseDemo";

it("plays the local WAV from the V2 showcase on user input", async () => {
  const index = fixtures.findIndex(
    ({ id }) => id === "imageShowcaseDemo",
  );
  expect(index).toBeGreaterThanOrEqual(0);
  expect(fixtures[index + 1]).toBe(audioShowcaseDemo);

  const result = await build({
    files: audioShowcaseDemo.files,
    rollup,
  });
  expect(result.runtimeVersion).toBe("v2");
  expect(result.html).toBeTruthy();
  const wave = await readFile(
    new URL(
      "../public/audio-showcase/reference-tone.wav",
      import.meta.url,
    ),
  );
  let wavRequests = 0;
  // Run under a subpath to catch root-only or srcdoc-relative URL mistakes.
  const server = createServer((req, res) => {
    if (req.url === "/demo/") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(
        '<!doctype html><iframe title="viz"></iframe>',
      );
    } else if (
      req.url === "/demo/audio-showcase/reference-tone.wav"
    ) {
      wavRequests++;
      res.writeHead(200, {
        "Content-Type": "audio/wav",
        "Content-Length": wave.length,
      });
      res.end(wave);
    } else {
      res.writeHead(404).end();
    }
  });
  const browser = await puppeteer.launch({
    args: ["--no-sandbox"],
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const { port } = server.address() as AddressInfo;
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/demo/`);
    const element = await page.waitForSelector("iframe");
    await element!.evaluate((el, html) => {
      el.srcdoc = html;
    }, result.html!);
    const frame = await element!.contentFrame();
    await frame!.waitForFunction(() => {
      const audio = document.querySelector("audio");
      return !!audio && audio.readyState >= 1;
    });
    const initial = await frame!.$eval("audio", (a) => ({
      duration: a.duration,
      paused: a.paused,
      controls: a.controls,
      time: a.currentTime,
    }));
    expect(initial).toEqual({
      duration: 2,
      paused: true,
      controls: true,
      time: 0,
    });
    expect(wavRequests).toBeGreaterThan(0);
    await frame!.focus("audio");
    await page.keyboard.press("Space");
    await frame!.waitForFunction(
      () =>
        document.querySelector("audio")!.currentTime >
          0.05 &&
        document.querySelector("#status")!.textContent ===
          "Playing",
    );
    await page.keyboard.press("Space");
    await frame!.waitForFunction(
      () =>
        document.querySelector("audio")!.paused &&
        document.querySelector("#status")!.textContent ===
          "Paused",
    );
    await page.keyboard.press("Space");
    await frame!.waitForFunction(
      () =>
        document.querySelector("audio")!.ended &&
        document.querySelector("#status")!.textContent ===
          "Finished",
    );
  } finally {
    await browser.close();
    if (server.listening)
      await new Promise<void>((resolve) =>
        server.close(() => resolve()),
      );
  }
}, 20_000);
