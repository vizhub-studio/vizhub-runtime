import { transform } from "sucrase";
import type { Plugin } from "rollup";

export function sucrasePlugin(
  additionalOptions = {},
): Plugin {
  return {
    name: "sucrase",
    transform(code, id) {
      const isPlainTypeScript = id.endsWith(".ts");
      if (!/\.[jt]sx?$/.test(id)) {
        return null;
      }

      const result = transform(code, {
        transforms: isPlainTypeScript
          ? ["typescript"]
          : ["jsx", "typescript"],

        // For source maps
        filePath: id,
        sourceMapOptions: {
          compiledFilename: "bundle.js",
        },
        production: true,
        ...additionalOptions,
      });

      return {
        code: result.code,
        map: result.sourceMap,
      };
    },
  };
}
