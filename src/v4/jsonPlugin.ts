import type { Plugin } from "rollup";
import { VIRTUAL_PREFIX } from "../common/virtualFileSystem.js";

// Only transform local JSON modules resolved by the V4 virtual filesystem.
export const jsonPlugin = (): Plugin => ({
  name: "vizhub-v4-json",
  transform(code, id) {
    if (
      !id.startsWith(VIRTUAL_PREFIX) ||
      !id.endsWith(".json")
    ) {
      return null;
    }

    const fileName = id.slice(VIRTUAL_PREFIX.length);
    try {
      JSON.parse(code);
    } catch (error) {
      this.error(
        "Invalid JSON in " +
          fileName +
          ": " +
          (error instanceof Error
            ? error.message
            : String(error)),
      );
    }

    // Preserve JSON.parse semantics, including own "__proto__" properties
    // and negative zero. Escape HTML-significant characters before Rollup
    // inlines this module into an HTML script.
    const literal = JSON.stringify(code)
      .replace(/</g, "\\u003c")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");

    return {
      code: "export default JSON.parse(" + literal + ");",
      map: { mappings: "" },
    };
  },
});
