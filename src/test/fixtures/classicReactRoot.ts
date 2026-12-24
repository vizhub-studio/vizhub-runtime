import type { FileCollection } from "@vizhub/viz-types";
import type { Page } from "puppeteer";

const packageJson = JSON.stringify({
  dependencies: { react: "18.2.0", "react-dom": "18.2.0" },
  vizhub: {
    libraries: {
      react: { path: "/umd/react.production.min.js" },
      "react-dom": {
        path: "/umd/react-dom.production.min.js",
      },
    },
  },
});

// No explicit global for react-dom/client: exercise the classic default.
// React and ReactDOM are loaded from their existing pinned UMD packages.
const counter = `
import React, { useState } from "react";
import { createRoot } from "react-dom/client";

function Counter() {
  const [count, setCount] = useState(0);
  return React.createElement(
    "button",
    { id: "counter", onClick: () => setCount(count + 1) },
    String(count),
  );
}
`;

export const classicReactRootV2: FileCollection = {
  "index.html": '<div id="root"></div>',
  "index.js":
    counter +
    `
    createRoot(document.getElementById("root")).render(
      React.createElement(Counter),
    );
  `,
  "package.json": packageJson,
};

export const classicReactRootV3: FileCollection = {
  "index.js":
    counter +
    `
    export function main(container) {
      const root = createRoot(container);
      root.render(React.createElement(Counter));
      return () => root.unmount();
    }
  `,
  "package.json": packageJson,
};

export async function clickClassicReactCounter(page: Page) {
  await page.waitForFunction(
    () =>
      document.querySelector("#counter")?.textContent ===
      "0",
    { timeout: 3_000 },
  );
  await page.click("#counter");
  await page.waitForFunction(
    () =>
      document.querySelector("#counter")?.textContent ===
      "1",
    { timeout: 3_000 },
  );
  return true;
}
