import type { VizHubRuntimeFixture } from "./fixtures/types";

/**
 * Read the `example` query parameter from a search string (e.g.
 * `"?example=d3DemoV4"`). Returns `null` when the parameter is absent or
 * blank.
 */
export const parseExampleId = (
  search: string,
): string | null => {
  const value = new URLSearchParams(search)
    .get("example")
    ?.trim();
  return value ? value : null;
};

/**
 * Find the fixture matching the given id, or `undefined` if there is no
 * match.
 */
export const resolveExample = (
  fixtures: Array<VizHubRuntimeFixture>,
  id: string,
): VizHubRuntimeFixture | undefined =>
  fixtures.find((fixture) => fixture.id === id);

/**
 * Return a search string with the `example` parameter set to the given id,
 * preserving any other existing parameters.
 */
export const withExampleParam = (
  search: string,
  id: string,
): string => {
  const params = new URLSearchParams(search);
  params.set("example", id);
  const query = params.toString();
  return query ? `?${query}` : "";
};
