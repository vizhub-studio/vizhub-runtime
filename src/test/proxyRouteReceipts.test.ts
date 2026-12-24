import { describe, expect, it } from "vitest";
import { proxyRouteReceipts } from "../build/proxyRouteReceipts";

const media = [
  { paths: ["/assets/logo.png"], media: true },
];
const capable = { supportsRasterMediaProxy: true };
describe("worker compiler receipts", () => {
  it("does not mistake an old media acknowledgement for raster support", () => {
    for (const compiler of [
      {},
      { supportsRasterMediaProxy: false },
      { supportsRasterMediaProxy: "true" },
    ]) {
      expect(proxyRouteReceipts(media, compiler)).toEqual({
        proxyRoutesApplied: true,
      });
    }
  });
  it("requires a configured media route as well as the compiler capability", () => {
    for (const routes of [undefined, []])
      expect(proxyRouteReceipts(routes, capable)).toEqual(
        {},
      );
    for (const routes of [
      [{ paths: ["/data/x"] }],
      [{ paths: [], media: true }],
    ]) {
      expect(proxyRouteReceipts(routes, capable)).toEqual({
        proxyRoutesApplied: true,
      });
    }
    expect(proxyRouteReceipts(media, capable)).toEqual({
      proxyRoutesApplied: true,
      rasterMediaProxyApplied: true,
    });
    // A subsequent build with no routes does not carry the prior receipt.
    expect(proxyRouteReceipts([], capable)).toEqual({});
  });
});
