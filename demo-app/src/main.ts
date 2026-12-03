import "./style.css";
import {
  createRuntime,
  createVizContent,
  VizHubRuntime,
} from "@vizhub/runtime";
import BuildWorker from "./buildWorker?worker";
import { demoButtons } from "./demoButtons";
import { fixtures } from "./fixtures";
import {
  parseExampleId,
  withExampleParam,
} from "./exampleSelection";

// Get the iframe from the DOM
const iframe = document.getElementById(
  "viz-iframe",
) as HTMLIFrameElement;

// Initialize the worker
const worker = new BuildWorker();

// Create the runtime in the iframe context
const runtime: VizHubRuntime = createRuntime({
  iframe,
  worker,
  resolveSlugKey: async (slugKey: string) => {
    const fixture = fixtures.find(
      (fixture) => fixture.slugKey === slugKey,
    );
    if (!fixture || !fixture.vizId) {
      return null;
    }
    return fixture.vizId;
  },
  getLatestContent: async (vizId) => {
    const fixture = fixtures.find(
      (fixture) => fixture.vizId === vizId,
    );
    if (!fixture) {
      return null;
    }
    return createVizContent(
      fixture.files,
      fixture.label,
      fixture.vizId,
    );
  },
  setBuildErrorMessage: (message) => {
    message && console.error("Build error:", message);
  },
});

// Expose runtime on the parent window for testing
window.runtime = runtime;

// Render the example buttons. Selecting one updates the URL so the
// current example is shareable and back/forward navigable.
const controller = demoButtons(runtime, fixtures, (id) => {
  history.pushState(
    null,
    "",
    withExampleParam(window.location.search, id),
  );
});

// Deep link support: ?example=<id>
const initialExampleId = parseExampleId(
  window.location.search,
);
if (initialExampleId) {
  if (!controller.selectExample(initialExampleId)) {
    console.warn(
      `[demo] Unknown example id: "${initialExampleId}"`,
    );
  }
}

window.addEventListener("popstate", () => {
  const exampleId = parseExampleId(window.location.search);
  if (exampleId) {
    controller.selectExample(exampleId);
  }
});
