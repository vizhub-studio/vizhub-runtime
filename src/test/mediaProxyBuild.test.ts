import { describe, expect, test } from "vitest";
import { build } from "../build";
import type { RuntimeProxyRoute } from "../build/types";

const proxyRoutes: RuntimeProxyRoute[] = [
  { paths: ["/assets/*", "assets/*"], media: true },
  { paths: ["/data/*"] },
];
const html =
  '<html><head></head><body><audio src="/assets/a.mp3"></audio><video src="https://example.com/v.mp4"></video><video><source src="assets/b.mp4"></video></body></html>';
const mockRollup = async () =>
  ({
    generate: async () => ({
      output: [
        {
          type: "chunk",
          code: "console.log('test');",
          fileName: "bundle.js",
        },
      ],
    }),
    close: async () => {},
  }) as any;

describe("host-configured media proxy build", () => {
  test("rewrites V1 literal sources before parsing; leaves external media alone", async () => {
    const result = await build({
      files: { "index.html": html },
      proxyRoutes,
    });
    expect(result.proxyRoutesApplied).toBe(true);
    expect(result.html).toContain(
      'data-magic-sandbox-src="/assets/a.mp3"',
    );
    expect(result.html).toContain(
      'data-magic-sandbox-src="assets/b.mp4"',
    );
    expect(result.html).toContain(
      'src="https://example.com/v.mp4"',
    );
  });

  test("does not retain routes across builds or rewrite unconfigured paths", async () => {
    await build({
      files: { "index.html": html },
      proxyRoutes,
    });
    const legacy = await build({
      files: { "index.html": html },
    });
    const unrelated = await build({
      files: { "index.html": html },
      proxyRoutes: [{ paths: ["/other/*"], media: true }],
    });
    expect(legacy.proxyRoutesApplied).toBeUndefined();
    expect(legacy.html).toContain(
      '<audio src="/assets/a.mp3">',
    );
    expect(unrelated.html).toContain(
      '<audio src="/assets/a.mp3">',
    );
  });

  test("V2 and V4 apply host routes", async () => {
    for (const [version, script] of [
      ["v2", '<script src="bundle.js"></script>'],
      [
        "v4",
        '<script type="module" src="./index.js"></script>',
      ],
    ]) {
      const result = await build({
        files: {
          "index.html": html.replace(
            "</body>",
            script + "</body>",
          ),
          "index.js": "console.log('test')",
        },
        rollup: mockRollup,
        proxyRoutes,
      });
      expect(result.runtimeVersion).toBe(version);
      expect(result.proxyRoutesApplied).toBe(true);
      expect(result.html).toContain(
        'data-magic-sandbox-src="/assets/a.mp3"',
      );
    }
  });

  test("V3 retains its generated template and hot-reload output", async () => {
    const result = await build({
      files: {
        "index.js": "export const main = () => {};",
        "package.json": JSON.stringify({
          dependencies: { d3: "7.0.0" },
        }),
      },
      rollup: mockRollup,
      proxyRoutes,
    });
    expect(result.runtimeVersion).toBe("v3");
    expect(result.proxyRoutesApplied).toBe(true);
    expect(result.html).toContain("viz-container");
    expect(result.html).toContain("/assets/*");
    expect(result.js).toBeDefined();
    expect(result.css).toBeDefined();
  });
});
