// where keys are file names and values are file contents.
export type runtimeVersion = "v1" | "v2" | "v3" | "v4";

/** Trusted host configuration; not a grant of access to any resource. */
export interface RuntimeProxyRoute {
  paths: string[];
  mimeType?: string;
  media?: boolean;
}

// The result from running a build.
export type BuildResult = {
  // Standalone HTML build,
  // including CSS, JS, and files for
  // fetch proxy.
  // This is the srcdoc for the iframe.
  html: string;

  // The compiler consumed the host routes before generating HTML.
  proxyRoutesApplied?: true;

  // Present only for a configured media route compiled with a sandbox
  // supporting native raster image sources. Not a resource access grant.
  rasterMediaProxyApplied?: true;

  // The version of the runtime used to build the HTML.
  runtimeVersion: runtimeVersion;

  // Isolated CSS styles,
  // for V3 hot reloading case only.
  css?: string;

  // Isolated JS build,
  // for V3 hot reloading case only.
  js?: string;
};
