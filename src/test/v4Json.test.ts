import puppeteer, { Browser } from "puppeteer";
import { rollup } from "rollup";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import { v4Build, v4BuildWithHotReload } from "../v4";
import { bundleESModule } from "../v4/bundleModule";

const indexHTML =
  '<html><body><div id="output"></div><script type="module" src="./main.js"></script></body></html>';
const mainJS =
  'import data from "./data.json"; document.getElementById("output").textContent = JSON.stringify(data);';
const filesWith = (json: string) => ({
  "index.html": indexHTML,
  "main.js": mainJS,
  "data.json": json,
});

describe("V4 JSON modules", () => {
  it.each([
    "null",
    "true",
    "42",
    '"hello"',
    "[]",
    "{}",
    '{"nested":[1,2]}',
  ])("bundles valid JSON %s", async (json) => {
    const code = await bundleESModule({
      entryPoint: "main.js",
      files: filesWith(json),
      rollup,
      enableSourcemap: false,
    });
    expect(code).toContain("JSON.parse");
    expect(code).not.toContain('from "./data.json"');
  });

  it("reports malformed JSON with the filename", async () => {
    await expect(
      v4Build({ files: filesWith('{"bad":}'), rollup }),
    ).rejects.toThrow(/Invalid JSON in data\.json/);
  });

  it("bundles relative JSON imports from JSX and TSX", async () => {
    for (const extension of ["jsx", "tsx"]) {
      const code = await bundleESModule({
        entryPoint: "main." + extension,
        files: {
          ["main." + extension]:
            'import data from "./nested/data.json"; console.log(data.value);',
          "nested/data.json": '{"value":123}',
        },
        rollup,
      });
      expect(code).toContain("123");
      expect(code).not.toContain(
        'from "./nested/data.json"',
      );
    }
  });

  describe("browser execution", () => {
    let browser: Browser;
    beforeAll(async () => {
      browser = await puppeteer.launch({
        args: ["--no-sandbox"],
      });
    });
    afterAll(async () => {
      if (browser) await browser.close();
    });

    it("preserves arbitrary JSON data in both source and inline script builds", async () => {
      const data = JSON.parse('{"__proto__":{"own":true}}');
      data.text =
        "</ScRiPt><script>window.injected = true</script><!--<script> $& $$ $' $" +
        String.fromCharCode(96) +
        " \u2028\u2029 😀";
      const json = JSON.stringify(data);
      for (const html of [
        indexHTML,
        '<html><body><div id="output"></div><script type="module">' +
          mainJS +
          "</script></body></html>",
      ]) {
        const result = await v4Build({
          files: { ...filesWith(json), "index.html": html },
          rollup,
        });
        const page = await browser.newPage();
        try {
          await page.setContent(result["index.html"]);
          await page.waitForFunction(() =>
            Boolean(
              document.getElementById("output")
                ?.textContent,
            ),
          );
          expect(
            await page.$eval(
              "#output",
              (el) => el.textContent,
            ),
          ).toBe(json);
          expect(
            await page.evaluate(() => "injected" in window),
          ).toBe(false);
        } finally {
          await page.close();
        }
      }
    });

    it("hot reloads JSON-only changes and recovers after invalid JSON without navigating the iframe", async () => {
      const initial = await v4BuildWithHotReload({
        files: filesWith('{"tasks":["first"]}'),
        rollup,
      });
      const page = await browser.newPage();
      try {
        await page.setContent('<iframe id="viz"></iframe>');
        await page.$eval(
          "#viz",
          (el, html) => {
            (el as HTMLIFrameElement).srcdoc = html;
          },
          initial.files["index.html"],
        );
        const handle = await page.$("iframe");
        const frame = await handle?.contentFrame();
        if (!frame) throw new Error("Missing test iframe");
        await frame.waitForFunction(
          () =>
            document.getElementById("output")
              ?.textContent === '{"tasks":["first"]}',
        );
        await frame.evaluate(() => {
          document.documentElement.dataset.reloadSentinel =
            "preserved";
        });

        await expect(
          v4BuildWithHotReload({
            files: filesWith('{"tasks":}'),
            rollup,
          }),
        ).rejects.toThrow(/Invalid JSON in data\.json/);
        expect(
          await frame.$eval(
            "#output",
            (el) => el.textContent,
          ),
        ).toBe('{"tasks":["first"]}');

        const updated = await v4BuildWithHotReload({
          files: filesWith('{"tasks":["first","second"]}'),
          rollup,
        });
        await page.$eval(
          "#viz",
          (el, js) => {
            (
              el as HTMLIFrameElement
            ).contentWindow?.postMessage(
              { type: "runJS", js },
              "*",
            );
          },
          updated.bundledJS,
        );
        await frame.waitForFunction(
          () =>
            document.getElementById("output")
              ?.textContent ===
            '{"tasks":["first","second"]}',
        );
        expect(
          await frame.evaluate(
            () =>
              document.documentElement.dataset
                .reloadSentinel,
          ),
        ).toBe("preserved");
      } finally {
        await page.close();
      }
    });
  });
});
