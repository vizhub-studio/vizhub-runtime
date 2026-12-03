import { VizHubRuntime } from "@vizhub/runtime";
import { VizHubRuntimeFixture } from "./fixtures/types";
import { resolveExample } from "./exampleSelection";

export type DemoController = {
  /**
   * Run the fixture with the given id. Returns `false` when no fixture
   * matches, leaving the current selection untouched.
   */
  selectExample: (id: string) => boolean;
};

export const demoButtons = (
  runtime: VizHubRuntime,
  fixtures: Array<VizHubRuntimeFixture>,
  onSelect?: (id: string) => void,
): DemoController => {
  const buttonContainer = document.getElementById(
    "button-container",
  );

  const buttons = new Map<string, HTMLButtonElement>();
  let currentExample: string | undefined;

  const selectExample = (id: string): boolean => {
    const fixture = resolveExample(fixtures, id);
    if (!fixture) {
      return false;
    }

    console.log(`Loading ${fixture.label}...`);
    runtime.run({
      files: fixture.files,

      // Enable hot reloading when running the same example twice
      enableHotReloading: id === currentExample,
      vizId: fixture.vizId,
    });
    currentExample = id;

    buttons.forEach((button, buttonId) => {
      button.classList.toggle("active", buttonId === id);
    });

    return true;
  };

  if (!buttonContainer) {
    console.error("Button container not found");
    return { selectExample };
  }

  // Create buttons from configurations
  fixtures.forEach(({ id, label, status }) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = "status-" + status;

    // Add event listener
    button.addEventListener("click", () => {
      if (selectExample(id)) {
        onSelect?.(id);
      }
    });

    buttons.set(id, button);
    buttonContainer.appendChild(button);
  });

  return { selectExample };
};
