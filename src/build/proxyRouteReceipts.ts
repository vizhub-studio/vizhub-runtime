import type {
  BuildResult,
  RuntimeProxyRoute,
} from "./types";

// Read from the compiler in the build worker, not from a host flag, a
// package.json range, or generated HTML. Older compilers have no marker.
export function proxyRouteReceipts(
  routes: RuntimeProxyRoute[] | undefined,
  compiler: object,
): Pick<
  BuildResult,
  "proxyRoutesApplied" | "rasterMediaProxyApplied"
> {
  if (!routes?.length) return {};
  if (
    routes.some(
      (route) =>
        route.media === true && route.paths.length > 0,
    ) &&
    Reflect.get(compiler, "supportsRasterMediaProxy") ===
      true
  ) {
    return {
      proxyRoutesApplied: true,
      rasterMediaProxyApplied: true,
    };
  }
  return { proxyRoutesApplied: true };
}
