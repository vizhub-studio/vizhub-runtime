import { Browser, Page } from "puppeteer";
import { rollup } from "rollup";
import { expect } from "vitest";
import type { VizCache } from "../v3/vizCache";
import type {
  FileCollection,
  VizId,
} from "@vizhub/viz-types";
import type { SlugCache } from "../v3/slugCache";
import type { SvelteCompiler } from "../v3/transformSvelte";
import { build, type BuildResult } from "../build";

const DEBUG = false;

export async function testInBrowser({
  browser,
  files,
  vizCache,
  slugCache,
  vizId,
  expectedLog,
  evaluateInBrowser,
  expectedRuntimeVersion,
  expectNoRuntimeErrors = false,
  getSvelteCompiler,
}: {
  browser: Browser;
  files?: FileCollection;
  vizCache?: VizCache;
  slugCache?: SlugCache;
  vizId?: VizId;
  expectedLog?: string | RegExp;
  evaluateInBrowser?: (page: Page) => Promise<any>;
  expectedRuntimeVersion?: BuildResult["runtimeVersion"];
  expectNoRuntimeErrors?: boolean;
  getSvelteCompiler?: () => Promise<SvelteCompiler>;
}) {
  const page: Page = await browser.newPage();
  try {
    // Capture console.log output
    const logs: string[] = [];
    const runtimeErrors: string[] = [];
    page.on("console", (message) => {
      logs.push(message.text());
      // Classic v3 catches main() failures and reports them to console.
      if (message.type() === "error") {
        runtimeErrors.push(message.text());
      }
    });

    // Capture page errors
    page.on("pageerror", (error) => {
      runtimeErrors.push(String(error));
      console.error("[testInBrowser] pageerror:", error);
    });

    // Load the HTML
    const { html, runtimeVersion } = await build({
      files,
      vizCache,
      slugCache,
      vizId,
      rollup,
      getSvelteCompiler,
    });
    if (expectedRuntimeVersion) {
      expect(runtimeVersion).toBe(expectedRuntimeVersion);
    }
    await page.setContent(html);

    // Wait a bit for scripts to execute
    await new Promise((resolve) =>
      setTimeout(resolve, 100),
    );

    DEBUG && console.log("[testInBrowser] html:", html);
    DEBUG && console.log("[testInBrowser] logs:", logs);

    // Check console output
    if (typeof expectedLog === "string") {
      expect(logs).toContain(expectedLog);
    } else if (expectedLog instanceof RegExp) {
      // If it's a RegExp, find a log that matches
      const matchingLog = logs.find((log) =>
        expectedLog.test(log),
      );
      expect(matchingLog).toBeDefined();
    }

    // If evaluateInBrowser is provided, run it and expect the result to be truthy
    if (evaluateInBrowser) {
      const result = await evaluateInBrowser(page);
      expect(result).toBeTruthy();
    }
  } finally {
    try {
      if (expectNoRuntimeErrors) {
        expect(runtimeErrors).toEqual([]);
      }
    } finally {
      await page.close();
    }
  }
}
