import { describe, it, expect } from "vitest";
import {
  parseExampleId,
  resolveExample,
  withExampleParam,
} from "../src/exampleSelection";
import type { VizHubRuntimeFixture } from "../src/fixtures/types";

const fixtures = [
  {
    id: "d3DemoV4",
    label: "D3 Demo (v4)",
    status: "working",
    files: {},
  },
  {
    id: "reactDemoV2",
    label: "React Demo (v2)",
    status: "working",
    files: {},
  },
] as unknown as Array<VizHubRuntimeFixture>;

describe("parseExampleId", () => {
  it("reads the example parameter", () => {
    expect(parseExampleId("?example=d3DemoV4")).toBe(
      "d3DemoV4",
    );
  });

  it("ignores other parameters", () => {
    expect(
      parseExampleId("?foo=bar&example=reactDemoV2"),
    ).toBe("reactDemoV2");
  });

  it("returns null when absent", () => {
    expect(parseExampleId("")).toBeNull();
    expect(parseExampleId("?foo=bar")).toBeNull();
  });

  it("returns null for a blank value", () => {
    expect(parseExampleId("?example=")).toBeNull();
    expect(parseExampleId("?example=%20")).toBeNull();
  });
});

describe("resolveExample", () => {
  it("finds a fixture by id", () => {
    expect(
      resolveExample(fixtures, "d3DemoV4")?.label,
    ).toBe("D3 Demo (v4)");
  });

  it("returns undefined for an unknown id", () => {
    expect(
      resolveExample(fixtures, "nope"),
    ).toBeUndefined();
  });
});

describe("withExampleParam", () => {
  it("sets the example parameter", () => {
    expect(withExampleParam("", "d3DemoV4")).toBe(
      "?example=d3DemoV4",
    );
  });

  it("preserves existing parameters", () => {
    expect(withExampleParam("?foo=bar", "d3DemoV4")).toBe(
      "?foo=bar&example=d3DemoV4",
    );
  });

  it("replaces an existing example parameter", () => {
    expect(
      withExampleParam("?example=old&foo=bar", "d3DemoV4"),
    ).toBe("?example=d3DemoV4&foo=bar");
  });
});
